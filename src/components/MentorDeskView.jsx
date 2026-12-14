import React, { useMemo, useState } from 'react';
import { CATEGORIES, LEVELS } from '../data/seedData.js';
import {
  getMemberById,
  getOfferAverageRating,
  getOpenFutureSlots,
} from '../domain/skillSwapRules.js';
import { formatDateTime, toLocalDateTimeInputValue } from '../utils/formatters.js';

export default function MentorDeskView({
  state,
  activeMember,
  now,
  onCreateOffer,
  onCompleteSession,
}) {
  const defaultFutureSlot = useMemo(
    () => toLocalDateTimeInputValue(now + 24 * 60 * 60 * 1000),
    [now]
  );

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [level, setLevel] = useState(LEVELS[0]);
  const [duration, setDuration] = useState(30);
  const [cost, setCost] = useState('2');
  const [slotDraft, setSlotDraft] = useState(defaultFutureSlot);
  const [slots, setSlots] = useState([]);
  const [formError, setFormError] = useState('');

  // Mentor's own offers
  const myOffers = useMemo(
    () => state.offers.filter((o) => o.mentorId === activeMember.id),
    [state.offers, activeMember.id]
  );

  // All bookings for this mentor's offers, sorted ascending by startTime
  const incomingBookings = useMemo(() => {
    return state.sessions
      .filter((s) => s.mentorId === activeMember.id)
      .slice()
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }, [state.sessions, activeMember.id]);

  function handleAddSlot() {
    setFormError('');
    if (!slotDraft) {
      setFormError('Choose a date and time before adding a slot.');
      return;
    }
    const ms = new Date(slotDraft).getTime();
    if (Number.isNaN(ms) || ms <= Date.now()) {
      setFormError('Slot time must be in the future.');
      return;
    }
    const iso = new Date(ms).toISOString();
    if (slots.includes(iso)) {
      setFormError('That time slot is already in your list.');
      return;
    }
    setSlots((prev) =>
      [...prev, iso].sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
    );
  }

  function handleRemoveSlot(iso) {
    setSlots((prev) => prev.filter((item) => item !== iso));
  }

  function handleSubmitOffer(e) {
    e.preventDefault();
    setFormError('');
    const result = onCreateOffer({
      title,
      category,
      level,
      duration,
      cost,
      slotTimes: slots,
    });

    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    // Clear form fields on success
    setTitle('');
    setSlots([]);
  }

  return (
    <div className="mentor-layout">
      <section className="panel" aria-labelledby="mentor-bookings-heading">
        <div className="panel-header">
          <div>
            <h2 id="mentor-bookings-heading">Incoming Mentor Bookings</h2>
            <p className="muted-text">
              Sorted by start time. Credits are earned only when you mark a Booked session
              Completed after its start time.
            </p>
          </div>
          <span className="count-pill">{incomingBookings.length} bookings</span>
        </div>

        {incomingBookings.length === 0 ? (
          <div className="empty-state">
            <p>No learners have booked {activeMember.name}’s offers yet.</p>
          </div>
        ) : (
          <div className="sessions-list">
            {incomingBookings.map((session) => {
              const learner = getMemberById(state, session.learnerId);
              const hasStarted = now >= new Date(session.startTime).getTime();

              return (
                <article key={session.id} className="session-card">
                  <div className="session-main">
                    <div className="session-title-row">
                      <code className="id-chip">{session.id}</code>
                      <h3 className="session-title">{session.title}</h3>
                      <span className={`status-badge status-${session.status.toLowerCase()}`}>
                        {session.status}
                      </span>
                    </div>
                    <div className="session-details-grid">
                      <div>
                        <span className="detail-label">Learner</span>
                        <span>{learner ? learner.name : 'Unknown'}</span>
                      </div>
                      <div>
                        <span className="detail-label">Start Time</span>
                        <span>
                          {formatDateTime(session.startTime)} ({session.duration} min)
                        </span>
                      </div>
                      <div>
                        <span className="detail-label">Mentor Payout</span>
                        <span>
                          {session.cost} {session.cost === 1 ? 'credit' : 'credits'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="session-actions">
                    {session.status === 'Booked' && (
                      <div className="complete-action-box">
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            hasStarted ? 'btn-primary' : 'btn-muted-action'
                          }`}
                          onClick={() => onCompleteSession(session.id)}
                        >
                          Mark Completed (+{session.cost} cr)
                        </button>
                        {!hasStarted && (
                          <span className="muted-text small-note">
                            Available after start time
                          </span>
                        )}
                      </div>
                    )}

                    {session.status === 'Completed' && (
                      <span className="earned-badge">
                        Completed • +{session.cost} cr credited
                      </span>
                    )}

                    {session.status === 'Cancelled' && (
                      <span className="muted-text">Cancelled • Never credited</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <div className="mentor-two-col">
        <section className="panel" aria-labelledby="create-offer-heading">
          <div className="panel-header">
            <div>
              <h2 id="create-offer-heading">Create Skill Offer</h2>
              <p className="muted-text">
                Publish a 30 or 60-minute session (1–5 credits) with at least one future slot.
              </p>
            </div>
          </div>

          <form className="offer-form" onSubmit={handleSubmitOffer} noValidate>
            <div className="form-field">
              <label htmlFor="offer-title" className="control-label">
                Skill Title
              </label>
              <input
                id="offer-title"
                type="text"
                className="text-input"
                placeholder="e.g. React Hooks Workshop"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-field">
                <label htmlFor="offer-category" className="control-label">
                  Category
                </label>
                <select
                  id="offer-category"
                  className="select-input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="offer-level" className="control-label">
                  Level
                </label>
                <select
                  id="offer-level"
                  className="select-input"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                >
                  {LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-field">
                <label htmlFor="offer-duration" className="control-label">
                  Duration
                </label>
                <select
                  id="offer-duration"
                  className="select-input"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                >
                  <option value={30}>30 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="offer-cost" className="control-label">
                  Cost (1–5 credits)
                </label>
                <input
                  id="offer-cost"
                  type="number"
                  min={1}
                  max={5}
                  step={1}
                  className="text-input"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="offer-slot" className="control-label">
                Future Time Slots
              </label>
              <div className="slot-adder-row">
                <input
                  id="offer-slot"
                  type="datetime-local"
                  className="text-input"
                  value={slotDraft}
                  onChange={(e) => setSlotDraft(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleAddSlot}
                >
                  Add Slot
                </button>
              </div>

              {slots.length > 0 ? (
                <ul className="slot-chips">
                  {slots.map((iso) => (
                    <li key={iso} className="slot-chip">
                      <span>{formatDateTime(iso)}</span>
                      <button
                        type="button"
                        className="chip-remove"
                        aria-label={`Remove slot ${formatDateTime(iso)}`}
                        onClick={() => handleRemoveSlot(iso)}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted-text small-note">
                  No slots added yet. Add at least one future time slot.
                </p>
              )}
            </div>

            {formError && (
              <div className="inline-error" role="alert">
                {formError}
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-block">
              Publish Offer
            </button>
          </form>
        </section>

        <section className="panel" aria-labelledby="my-offers-heading">
          <div className="panel-header">
            <div>
              <h2 id="my-offers-heading">Your Published Offers</h2>
              <p className="muted-text">
                Offers taught by {activeMember.name}.
              </p>
            </div>
            <span className="count-pill">{myOffers.length} offers</span>
          </div>

          {myOffers.length === 0 ? (
            <div className="empty-state">
              <p>You have not published any offers yet.</p>
            </div>
          ) : (
            <div className="compact-offers-list">
              {myOffers.map((offer) => {
                const openCount = getOpenFutureSlots(offer, now).length;
                const avg = getOfferAverageRating(offer);
                return (
                  <div key={offer.id} className="compact-offer-item">
                    <div>
                      <h4>{offer.title}</h4>
                      <p className="muted-text small-note">
                        {offer.category} • {offer.level} • {offer.duration} min • {offer.cost} cr
                      </p>
                    </div>
                    <div className="compact-offer-right">
                      <span
                        className={`status-badge ${
                          openCount === 0 ? 'status-muted' : 'status-open'
                        }`}
                      >
                        {openCount === 0 ? 'Fully Booked' : `${openCount} open`}
                      </span>
                      <span className="muted-text small-note">
                        {offer.ratingCount > 0 ? `${avg.toFixed(1)} ★` : 'Unrated'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
