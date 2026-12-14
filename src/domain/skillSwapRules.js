/**
 * Shared SkillSwap business rules and state helpers.
 *
 * Design principles:
 * 1. Pure functions: every action returns `{ ok: true, state, ... }` or `{ ok: false, error }`.
 * 2. Validate-before-mutate: if any check fails, the original state is returned untouched,
 *    so wallet, ledger, session, and slot remain consistent.
 * 3. Ledger as single source of truth: a member's wallet balance is always calculated
 *    directly by summing their ledger entries.
 */

import { CATEGORIES, LEVELS } from '../data/seedData.js';

export const MAX_ACTIVE_BOOKINGS = 3;
export const FULL_REFUND_WINDOW_MS = 2 * 60 * 60 * 1000; // 2 hours
export const ALLOWED_DURATIONS = [30, 60];
export const MIN_COST = 1;
export const MAX_COST = 5;

const MINUTE_MS = 60 * 1000;

/**
 * Computes a member's current credit balance directly from their ledger entries.
 * Because balance is derived from the ledger, it can never drift out of sync.
 */
export function getMemberBalance(state, memberId) {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((total, entry) => total + entry.amount, 0);
}

/**
 * Returns a member's ledger entries sorted newest first.
 */
export function getMemberLedger(state, memberId) {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Looks up a member by ID.
 */
export function getMemberById(state, memberId) {
  return state.members.find((m) => m.id === memberId) || null;
}

/**
 * Computes an offer's rounded average rating (e.g. 4.8) or 0 if unrated.
 */
export function getOfferAverageRating(offer) {
  if (!offer.ratingCount || offer.ratingCount <= 0) return 0;
  return Number((offer.ratingSum / offer.ratingCount).toFixed(1));
}

/**
 * Returns open (unbooked and strictly future) slots for an offer, sorted chronologically.
 */
export function getOpenFutureSlots(offer, now = Date.now()) {
  return offer.slots
    .filter((slot) => !slot.isBooked && new Date(slot.startTime).getTime() > now)
    .slice()
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
}

/**
 * Checks whether two time intervals [startA, endA) and [startB, endB) overlap.
 * Back-to-back sessions (where endA === startB) do NOT overlap.
 */
export function intervalsOverlap(startA, durationAMin, startB, durationBMin) {
  const endA = startA + durationAMin * MINUTE_MS;
  const endB = startB + durationBMin * MINUTE_MS;
  return startA < endB && startB < endA;
}

/**
 * Books a future slot for a learner.
 *
 * Rules checked before any state change:
 * - Member, offer, and slot must exist
 * - Member cannot book their own offer
 * - Slot must be unbooked and strictly in the future
 * - Learner must have enough credits (>= offer.cost)
 * - Learner cannot exceed 3 active ('Booked') bookings
 * - Learner cannot have an overlapping active ('Booked') session (as learner or mentor)
 */
export function bookSession(state, { learnerId, offerId, slotId }, now = Date.now()) {
  const learner = getMemberById(state, learnerId);
  if (!learner) {
    return { ok: false, error: 'Selected member was not found.' };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Skill offer was not found.' };
  }

  if (offer.mentorId === learnerId) {
    return { ok: false, error: 'You cannot book your own skill offer.' };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, error: 'Selected time slot does not exist.' };
  }

  if (slot.isBooked) {
    return { ok: false, error: 'This time slot is already booked.' };
  }

  const slotStartMs = new Date(slot.startTime).getTime();
  if (Number.isNaN(slotStartMs) || slotStartMs <= now) {
    return { ok: false, error: 'Only future time slots can be booked.' };
  }

  const balance = getMemberBalance(state, learnerId);
  if (balance < offer.cost) {
    return {
      ok: false,
      error: `Insufficient credits. You have ${balance}, but this session costs ${offer.cost}.`,
    };
  }

  const activeLearnerSessions = state.sessions.filter(
    (s) => s.learnerId === learnerId && s.status === 'Booked'
  );
  if (activeLearnerSessions.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `Booking limit reached: you already have ${MAX_ACTIVE_BOOKINGS} active bookings.`,
    };
  }

  // Prevent scheduling conflicts with any active session where the member is learner or mentor
  const activeMemberSessions = state.sessions.filter(
    (s) => s.status === 'Booked' && (s.learnerId === learnerId || s.mentorId === learnerId)
  );
  const conflict = activeMemberSessions.find((existing) =>
    intervalsOverlap(
      slotStartMs,
      offer.duration,
      new Date(existing.startTime).getTime(),
      existing.duration
    )
  );
  if (conflict) {
    return {
      ok: false,
      error: `Time conflict with your active session "${conflict.title}" (${conflict.id}).`,
    };
  }

  // Validation passed -> build immutable next state atomically
  const bookingId = `BK-${state.nextBookingNumber}`;
  const ledgerId = `LED-${state.nextLedgerNumber}`;
  const nowIso = new Date(now).toISOString();

  const newSession = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    title: offer.title,
    mentorId: offer.mentorId,
    learnerId,
    startTime: slot.startTime,
    duration: offer.duration,
    cost: offer.cost,
    status: 'Booked',
    createdAt: nowIso,
    cancelledAt: null,
    completedAt: null,
    rating: null,
    ratedAt: null,
  };

  const newLedgerEntry = {
    id: ledgerId,
    memberId: learnerId,
    type: 'BOOKING',
    amount: -offer.cost,
    description: `Booked: ${offer.title}`,
    sessionId: bookingId,
    createdAt: nowIso,
  };

  const nextOffers = state.offers.map((o) => {
    if (o.id !== offerId) return o;
    return {
      ...o,
      slots: o.slots.map((s) =>
        s.id === slotId ? { ...s, isBooked: true, bookingId } : s
      ),
    };
  });

  return {
    ok: true,
    bookingId,
    session: newSession,
    state: {
      ...state,
      nextBookingNumber: state.nextBookingNumber + 1,
      nextLedgerNumber: state.nextLedgerNumber + 1,
      offers: nextOffers,
      sessions: [newSession, ...state.sessions],
      ledger: [...state.ledger, newLedgerEntry],
    },
  };
}

/**
 * Calculates the refund credits for cancelling a Booked session at `now`.
 * >= 2 hours before start -> 100% refund
 * <  2 hours before start -> 50% refund, rounded down (Math.floor)
 */
export function calculateCancellationRefund(session, now = Date.now()) {
  const startMs = new Date(session.startTime).getTime();
  const msUntilStart = startMs - now;
  const isFullRefund = msUntilStart >= FULL_REFUND_WINDOW_MS;
  const refundAmount = isFullRefund ? session.cost : Math.floor(session.cost * 0.5);
  return {
    isFullRefund,
    refundAmount,
    msUntilStart,
  };
}

/**
 * Cancels a Booked session for its learner, issues the policy refund,
 * records the ledger entry, and reopens the reserved time slot.
 */
export function cancelSession(state, { memberId, sessionId }, now = Date.now()) {
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session) {
    return { ok: false, error: 'Booking not found.' };
  }

  if (session.learnerId !== memberId) {
    return { ok: false, error: 'Only the learner who booked this session can cancel it.' };
  }

  if (session.status === 'Completed') {
    return { ok: false, error: 'Completed sessions cannot be cancelled.' };
  }

  if (session.status === 'Cancelled') {
    return { ok: false, error: 'This session is already cancelled.' };
  }

  if (session.status !== 'Booked') {
    return { ok: false, error: 'Only Booked sessions can be cancelled.' };
  }

  const { isFullRefund, refundAmount } = calculateCancellationRefund(session, now);
  const nowIso = new Date(now).toISOString();
  const ledgerId = `LED-${state.nextLedgerNumber}`;

  const policyLabel = isFullRefund ? 'full refund (>= 2h notice)' : '50% refund (< 2h notice)';
  const refundEntry = {
    id: ledgerId,
    memberId: session.learnerId,
    type: 'REFUND',
    amount: refundAmount,
    description: `Cancelled: ${session.title} — ${policyLabel}`,
    sessionId: session.id,
    createdAt: nowIso,
  };

  // Reopen the slot so another learner can book it (if it is still in the future)
  const nextOffers = state.offers.map((o) => {
    if (o.id !== session.offerId) return o;
    return {
      ...o,
      slots: o.slots.map((s) =>
        s.id === session.slotId ? { ...s, isBooked: false, bookingId: null } : s
      ),
    };
  });

  const nextSessions = state.sessions.map((s) =>
    s.id === sessionId ? { ...s, status: 'Cancelled', cancelledAt: nowIso } : s
  );

  return {
    ok: true,
    refundAmount,
    isFullRefund,
    state: {
      ...state,
      nextLedgerNumber: state.nextLedgerNumber + 1,
      offers: nextOffers,
      sessions: nextSessions,
      ledger: [...state.ledger, refundEntry],
    },
  };
}

/**
 * Marks a Booked session as Completed and credits the mentor.
 *
 * Rules:
 * - Only the session's mentor can mark it Completed
 * - Session must currently be in 'Booked' status (never credit Cancelled or already Completed)
 * - Current time must be at or after the session's start time
 */
export function completeSession(state, { mentorId, sessionId }, now = Date.now()) {
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session) {
    return { ok: false, error: 'Session not found.' };
  }

  if (session.mentorId !== mentorId) {
    return { ok: false, error: 'Only the mentor of this session can mark it completed.' };
  }

  if (session.status === 'Cancelled') {
    return { ok: false, error: 'Cancelled sessions cannot be completed or credited.' };
  }

  if (session.status === 'Completed') {
    return { ok: false, error: 'This session is already marked completed.' };
  }

  const startMs = new Date(session.startTime).getTime();
  if (now < startMs) {
    return {
      ok: false,
      error: 'You can mark a session completed only after its scheduled start time.',
    };
  }

  const nowIso = new Date(now).toISOString();
  const ledgerId = `LED-${state.nextLedgerNumber}`;

  const earningEntry = {
    id: ledgerId,
    memberId: session.mentorId,
    type: 'EARNING',
    amount: session.cost,
    description: `Mentor earning: ${session.title}`,
    sessionId: session.id,
    createdAt: nowIso,
  };

  const nextSessions = state.sessions.map((s) =>
    s.id === sessionId ? { ...s, status: 'Completed', completedAt: nowIso } : s
  );

  return {
    ok: true,
    earnedCredits: session.cost,
    state: {
      ...state,
      nextLedgerNumber: state.nextLedgerNumber + 1,
      sessions: nextSessions,
      ledger: [...state.ledger, earningEntry],
    },
  };
}

/**
 * Submits a learner's rating (1-5) for a Completed session and updates the offer's average.
 */
export function rateSession(state, { learnerId, sessionId, rating }, now = Date.now()) {
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session) {
    return { ok: false, error: 'Session not found.' };
  }

  if (session.learnerId !== learnerId) {
    return { ok: false, error: 'Only the learner who attended can rate this session.' };
  }

  if (session.status !== 'Completed') {
    return { ok: false, error: 'You can only rate a session after it is completed.' };
  }

  if (session.rating !== null && session.rating !== undefined) {
    return { ok: false, error: 'You have already rated this session.' };
  }

  const parsedRating = Number(rating);
  if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
    return { ok: false, error: 'Rating must be a whole number from 1 to 5.' };
  }

  const nowIso = new Date(now).toISOString();

  const nextSessions = state.sessions.map((s) =>
    s.id === sessionId ? { ...s, rating: parsedRating, ratedAt: nowIso } : s
  );

  const nextOffers = state.offers.map((o) => {
    if (o.id !== session.offerId) return o;
    return {
      ...o,
      ratingSum: o.ratingSum + parsedRating,
      ratingCount: o.ratingCount + 1,
    };
  });

  return {
    ok: true,
    rating: parsedRating,
    state: {
      ...state,
      sessions: nextSessions,
      offers: nextOffers,
    },
  };
}

/**
 * Validates and creates a new mentor offer with at least one future time slot.
 */
export function createOffer(
  state,
  { mentorId, title, category, level, duration, cost, slotTimes },
  now = Date.now()
) {
  const mentor = getMemberById(state, mentorId);
  if (!mentor) {
    return { ok: false, error: 'Mentor account not found.' };
  }

  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  if (cleanTitle.length < 3) {
    return { ok: false, error: 'Offer title must be at least 3 characters long.' };
  }

  if (!CATEGORIES.includes(category)) {
    return { ok: false, error: 'Please select a valid skill category.' };
  }

  if (!LEVELS.includes(level)) {
    return { ok: false, error: 'Please select a valid skill level.' };
  }

  const parsedDuration = Number(duration);
  if (!ALLOWED_DURATIONS.includes(parsedDuration)) {
    return { ok: false, error: 'Duration must be either 30 or 60 minutes.' };
  }

  const parsedCost =
    cost === '' || cost === null || cost === undefined ? Number.NaN : Number(cost);
  if (!Number.isInteger(parsedCost) || parsedCost < MIN_COST || parsedCost > MAX_COST) {
    return { ok: false, error: 'Cost must be a whole number between 1 and 5 credits.' };
  }

  if (!Array.isArray(slotTimes) || slotTimes.length === 0) {
    return { ok: false, error: 'Add at least one future time slot for your offer.' };
  }

  const seenTimestamps = new Set();
  const normalizedSlots = [];

  for (let i = 0; i < slotTimes.length; i += 1) {
    const ms = new Date(slotTimes[i]).getTime();
    if (Number.isNaN(ms) || ms <= now) {
      return { ok: false, error: 'Every time slot must be a valid date and time in the future.' };
    }
    const iso = new Date(ms).toISOString();
    if (seenTimestamps.has(iso)) {
      return { ok: false, error: 'Duplicate time slots are not allowed on the same offer.' };
    }
    seenTimestamps.add(iso);
    normalizedSlots.push({
      id: `slot-${state.nextOfferNumber}-${i + 1}-${now}`,
      startTime: iso,
      isBooked: false,
      bookingId: null,
    });
  }

  const newOffer = {
    id: `off-${state.nextOfferNumber}`,
    title: cleanTitle,
    mentorId,
    category,
    level,
    duration: parsedDuration,
    cost: parsedCost,
    ratingSum: 0,
    ratingCount: 0,
    slots: normalizedSlots,
  };

  return {
    ok: true,
    offer: newOffer,
    state: {
      ...state,
      nextOfferNumber: state.nextOfferNumber + 1,
      offers: [newOffer, ...state.offers],
    },
  };
}

/**
 * Recommends open offers from other mentors in categories the member has booked before.
 */
export function getRecommendedOffers(state, memberId, now = Date.now(), limit = 3) {
  const bookedOfferIds = new Set(
    state.sessions
      .filter((s) => s.learnerId === memberId && s.status !== 'Cancelled')
      .map((s) => s.offerId)
  );

  const preferredCategories = new Set(
    state.offers
      .filter((o) => bookedOfferIds.has(o.id))
      .map((o) => o.category)
  );

  if (preferredCategories.size === 0) return [];

  return state.offers
    .filter(
      (offer) =>
        offer.mentorId !== memberId &&
        preferredCategories.has(offer.category) &&
        !bookedOfferIds.has(offer.id) &&
        getOpenFutureSlots(offer, now).length > 0
    )
    .slice()
    .sort((a, b) => getOfferAverageRating(b) - getOfferAverageRating(a))
    .slice(0, limit);
}

/**
 * Ranks mentors by number of completed sessions, then earned credits, then average rating.
 */
export function getMentorLeaderboard(state) {
  return state.members
    .map((member) => {
      const completedSessions = state.sessions.filter(
        (s) => s.mentorId === member.id && s.status === 'Completed'
      );
      const earnedCredits = completedSessions.reduce((sum, s) => sum + s.cost, 0);
      const mentorOffers = state.offers.filter((o) => o.mentorId === member.id);
      const totalRatingSum = mentorOffers.reduce((sum, o) => sum + o.ratingSum, 0);
      const totalRatingCount = mentorOffers.reduce((sum, o) => sum + o.ratingCount, 0);
      const avgRating =
        totalRatingCount > 0 ? Number((totalRatingSum / totalRatingCount).toFixed(1)) : 0;

      return {
        memberId: member.id,
        name: member.name,
        completedCount: completedSessions.length,
        earnedCredits,
        avgRating,
        offerCount: mentorOffers.length,
      };
    })
    .sort(
      (a, b) =>
        b.completedCount - a.completedCount ||
        b.earnedCredits - a.earnedCredits ||
        b.avgRating - a.avgRating
    );
}
