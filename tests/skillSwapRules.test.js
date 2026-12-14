import test from 'node:test';
import assert from 'node:assert/strict';

import { createSeedState } from '../src/data/seedData.js';
import {
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  getMemberBalance,
  getMentorLeaderboard,
  getOfferAverageRating,
  getOpenFutureSlots,
  getRecommendedOffers,
  rateSession,
} from '../src/domain/skillSwapRules.js';

const BASE_NOW = new Date('2026-12-14T10:00:00.000Z').getTime();
const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;

test('seed data has >= 12 offers and every member balance agrees with ledger', () => {
  const state = createSeedState(BASE_NOW);
  assert.ok(state.offers.length >= 12);

  for (const member of state.members) {
    const ledgerSum = state.ledger
      .filter((entry) => entry.memberId === member.id)
      .reduce((acc, entry) => acc + entry.amount, 0);
    assert.equal(getMemberBalance(state, member.id), ledgerSum);
  }
});

test('booking succeeds for valid future slot, deducts credits, reserves slot, and logs ledger', () => {
  const state = createSeedState(BASE_NOW);
  const initialBalance = getMemberBalance(state, 'm-elena'); // 12 credits
  const offer = state.offers.find((o) => o.id === 'off-2'); // Aarav's offer, cost 2
  const openSlot = getOpenFutureSlots(offer, BASE_NOW)[0];

  const result = bookSession(
    state,
    { learnerId: 'm-elena', offerId: offer.id, slotId: openSlot.id },
    BASE_NOW
  );

  assert.equal(result.ok, true);
  assert.match(result.bookingId, /^BK-\d+$/);
  assert.equal(getMemberBalance(result.state, 'm-elena'), initialBalance - offer.cost);

  const updatedOffer = result.state.offers.find((o) => o.id === offer.id);
  const updatedSlot = updatedOffer.slots.find((s) => s.id === openSlot.id);
  assert.equal(updatedSlot.isBooked, true);
  assert.equal(updatedSlot.bookingId, result.bookingId);

  const ledgerEntry = result.state.ledger.find(
    (entry) => entry.sessionId === result.bookingId && entry.type === 'BOOKING'
  );
  assert.ok(ledgerEntry);
  assert.equal(ledgerEntry.amount, -offer.cost);
});

test('booking rejects own offer, past slot, unavailable slot, and insufficient credits without mutating state', () => {
  const state = createSeedState(BASE_NOW);

  // 1. Own offer
  const ownOffer = state.offers.find((o) => o.id === 'off-2'); // mentor m-aarav
  const ownResult = bookSession(
    state,
    { learnerId: 'm-aarav', offerId: ownOffer.id, slotId: ownOffer.slots[0].id },
    BASE_NOW
  );
  assert.equal(ownResult.ok, false);
  assert.equal(ownResult.state, undefined);

  // 2. Booked / unavailable slot
  const bookedOffer = state.offers.find((o) => o.id === 'off-1');
  const bookedResult = bookSession(
    state,
    { learnerId: 'm-elena', offerId: bookedOffer.id, slotId: bookedOffer.slots[0].id },
    BASE_NOW
  );
  assert.equal(bookedResult.ok, false);

  // 3. Past slot
  const pastTime = new Date(BASE_NOW + 10 * HOUR).getTime(); // slot-201 at +4h is now in the past
  const pastResult = bookSession(
    state,
    { learnerId: 'm-elena', offerId: 'off-2', slotId: 'slot-201' },
    pastTime
  );
  assert.equal(pastResult.ok, false);

  // 4. Insufficient credits: Aarav has 6 credits; booking off-3 (5) then off-9 (4) should fail
  const first = bookSession(
    state,
    { learnerId: 'm-aarav', offerId: 'off-3', slotId: 'slot-301' }, // wait off-3 is Aarav's own; use off-6 (cost 4)
    BASE_NOW
  );
  assert.equal(first.ok, false); // own offer check!
  const bookCost4 = bookSession(
    state,
    { learnerId: 'm-aarav', offerId: 'off-6', slotId: 'slot-601' }, // Maya's offer, cost 4 -> Aarav left with 2
    BASE_NOW
  );
  assert.equal(bookCost4.ok, true);
  assert.equal(getMemberBalance(bookCost4.state, 'm-aarav'), 2);

  const tooExpensive = bookSession(
    bookCost4.state,
    { learnerId: 'm-aarav', offerId: 'off-9', slotId: 'slot-901' }, // cost 4 > 2
    BASE_NOW
  );
  assert.equal(tooExpensive.ok, false);
  assert.equal(getMemberBalance(bookCost4.state, 'm-aarav'), 2);
});

test('booking rejects more than 3 active bookings and overlapping active sessions', () => {
  const state = createSeedState(BASE_NOW);

  // Elena has 0 active bookings and 12 credits.
  // Book 1: off-2 slot-202 (at +2 days, 30m) -> cost 2
  const r1 = bookSession(
    state,
    { learnerId: 'm-elena', offerId: 'off-2', slotId: 'slot-202' },
    BASE_NOW
  );
  assert.equal(r1.ok, true);

  // Attempt overlapping booking: off-5 slot-502 is ALSO at +2 days!
  const overlap = bookSession(
    r1.state,
    { learnerId: 'm-elena', offerId: 'off-5', slotId: 'slot-502' },
    BASE_NOW
  );
  assert.equal(overlap.ok, false);
  assert.match(overlap.error, /conflict/i);

  // Book 2: off-4 slot-401 (+6h, cost 1)
  const r2 = bookSession(
    r1.state,
    { learnerId: 'm-elena', offerId: 'off-4', slotId: 'slot-401' },
    BASE_NOW
  );
  assert.equal(r2.ok, true);

  // Book 3: off-6 slot-601 (+8h, cost 4)
  const r3 = bookSession(
    r2.state,
    { learnerId: 'm-elena', offerId: 'off-6', slotId: 'slot-601' },
    BASE_NOW
  );
  assert.equal(r3.ok, true);

  // Book 4 should fail due to max 3 active bookings
  const r4 = bookSession(
    r3.state,
    { learnerId: 'm-elena', offerId: 'off-7', slotId: 'slot-701' },
    BASE_NOW
  );
  assert.equal(r4.ok, false);
  assert.match(r4.error, /limit/i);
});

test('cancellation refunds 100% >= 2h before, 50% rounded down < 2h before, and reopens slot', () => {
  const state = createSeedState(BASE_NOW);

  // BK-1003: Maya booked off-1 (cost 3) at +26h -> >= 2h -> full refund of 3
  const fullCancel = cancelSession(state, { memberId: 'm-maya', sessionId: 'BK-1003' }, BASE_NOW);
  assert.equal(fullCancel.ok, true);
  assert.equal(fullCancel.refundAmount, 3);
  assert.equal(getMemberBalance(fullCancel.state, 'm-maya'), 10);
  const reopenedOffer = fullCancel.state.offers.find((o) => o.id === 'off-1');
  assert.equal(reopenedOffer.slots[0].isBooked, false);
  assert.equal(reopenedOffer.slots[0].bookingId, null);

  // Create a 3-credit booking starting in 60 minutes (< 2h) -> 50% of 3 rounded down = 1
  const offer3 = {
    id: 'off-test-3',
    title: 'Test 3 Credit Offer',
    mentorId: 'm-kabir',
    category: 'Music',
    level: 'Beginner',
    duration: 30,
    cost: 3,
    ratingSum: 0,
    ratingCount: 0,
    slots: [
      {
        id: 'slot-test-3',
        startTime: new Date(BASE_NOW + 60 * MINUTE).toISOString(),
        isBooked: false,
        bookingId: null,
      },
    ],
  };
  const customState = { ...state, offers: [...state.offers, offer3] };
  const booked = bookSession(
    customState,
    { learnerId: 'm-elena', offerId: 'off-test-3', slotId: 'slot-test-3' },
    BASE_NOW
  );
  assert.equal(booked.ok, true);
  assert.equal(getMemberBalance(booked.state, 'm-elena'), 9);

  const lateCancel = cancelSession(
    booked.state,
    { memberId: 'm-elena', sessionId: booked.bookingId },
    BASE_NOW
  );
  assert.equal(lateCancel.ok, true);
  assert.equal(lateCancel.refundAmount, 1); // floor(3 * 0.5) = 1
  assert.equal(getMemberBalance(lateCancel.state, 'm-elena'), 10);
});

test('mentor completion only allowed after start time, credits mentor, blocks cancel after completion', () => {
  const state = createSeedState(BASE_NOW);

  // BK-1003 starts in +26h -> mentor Aarav cannot complete it early
  const tooEarly = completeSession(
    state,
    { mentorId: 'm-aarav', sessionId: 'BK-1003' },
    BASE_NOW
  );
  assert.equal(tooEarly.ok, false);

  // BK-1001 started 90 minutes ago -> mentor Maya can complete it and earn 2 credits
  const mayaBefore = getMemberBalance(state, 'm-maya');
  const completed = completeSession(
    state,
    { mentorId: 'm-maya', sessionId: 'BK-1001' },
    BASE_NOW
  );
  assert.equal(completed.ok, true);
  assert.equal(completed.earnedCredits, 2);
  assert.equal(getMemberBalance(completed.state, 'm-maya'), mayaBefore + 2);

  // Learner Aarav cannot cancel BK-1001 after completion
  const cancelCompleted = cancelSession(
    completed.state,
    { memberId: 'm-aarav', sessionId: 'BK-1001' },
    BASE_NOW
  );
  assert.equal(cancelCompleted.ok, false);
});

test('rating allowed once per completed session (1-5) and updates offer average', () => {
  const state = createSeedState(BASE_NOW);

  // BK-1004 is Completed for Kabir on off-11 (initial sum 23, count 5 -> avg 4.6)
  const rated = rateSession(
    state,
    { learnerId: 'm-kabir', sessionId: 'BK-1004', rating: 5 },
    BASE_NOW
  );
  assert.equal(rated.ok, true);

  const updatedOffer = rated.state.offers.find((o) => o.id === 'off-11');
  assert.equal(updatedOffer.ratingSum, 28);
  assert.equal(updatedOffer.ratingCount, 6);
  assert.equal(getOfferAverageRating(updatedOffer), 4.7);

  // Second rating on same session must fail
  const secondRate = rateSession(
    rated.state,
    { learnerId: 'm-kabir', sessionId: 'BK-1004', rating: 4 },
    BASE_NOW
  );
  assert.equal(secondRate.ok, false);
});

test('createOffer validates duration, cost, and future slot', () => {
  const state = createSeedState(BASE_NOW);

  const badSlot = createOffer(
    state,
    {
      mentorId: 'm-elena',
      title: 'Past Workshop',
      category: 'Design',
      level: 'Beginner',
      duration: 30,
      cost: 2,
      slotTimes: [new Date(BASE_NOW - HOUR).toISOString()],
    },
    BASE_NOW
  );
  assert.equal(badSlot.ok, false);

  const valid = createOffer(
    state,
    {
      mentorId: 'm-elena',
      title: 'Time Blocking Mastery',
      category: 'Productivity',
      level: 'Intermediate',
      duration: 60,
      cost: 3,
      slotTimes: [new Date(BASE_NOW + 5 * HOUR).toISOString()],
    },
    BASE_NOW
  );
  assert.equal(valid.ok, true);
  assert.equal(valid.offer.slots.length, 1);

  const emptySlots = createOffer(
    state,
    {
      mentorId: 'm-elena',
      title: 'No Slots Offer',
      category: 'Design',
      level: 'Beginner',
      duration: 30,
      cost: 2,
      slotTimes: [],
    },
    BASE_NOW
  );
  assert.equal(emptySlots.ok, false);

  const emptyCost = createOffer(
    state,
    {
      mentorId: 'm-elena',
      title: 'Empty Cost Offer',
      category: 'Design',
      level: 'Beginner',
      duration: 30,
      cost: '',
      slotTimes: [new Date(BASE_NOW + 5 * HOUR).toISOString()],
    },
    BASE_NOW
  );
  assert.equal(emptyCost.ok, false);
});

test('cannot complete a cancelled session and recommendations + leaderboard reflect state', () => {
  const state = createSeedState(BASE_NOW);

  // Cancel BK-1002 then try to complete it as mentor Kabir after its start time
  const cancelled = cancelSession(state, { memberId: 'm-aarav', sessionId: 'BK-1002' }, BASE_NOW);
  assert.equal(cancelled.ok, true);

  const afterStart = BASE_NOW + 2 * HOUR;
  const completeCancelled = completeSession(
    cancelled.state,
    { mentorId: 'm-kabir', sessionId: 'BK-1002' },
    afterStart
  );
  assert.equal(completeCancelled.ok, false);

  // Aarav has booked Design & Music -> recommendations exclude Aarav's own offers and already booked offers
  const recs = getRecommendedOffers(state, 'm-aarav', BASE_NOW, 3);
  assert.ok(recs.length > 0);
  assert.ok(recs.every((o) => o.mentorId !== 'm-aarav'));
  assert.ok(recs.every((o) => o.category === 'Design' || o.category === 'Music'));

  // Elena completed BK-1004 so she leads the mentor leaderboard
  const board = getMentorLeaderboard(state);
  assert.equal(board[0].memberId, 'm-elena');
  assert.equal(board[0].completedCount, 1);
  assert.equal(board[0].earnedCredits, 2);
});
