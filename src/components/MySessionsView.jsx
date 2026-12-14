import React, { useMemo, useState } from 'react';
import {
  calculateCancellationRefund,
  getMemberById,
  MAX_ACTIVE_BOOKINGS,
} from '../domain/skillSwapRules.js';
import { formatDateTime } from '../utils/formatters.js';

export default function MySessionsView({
  state,
  activeMember,
  now,
  onCancelSession,
  onRateSession,
  onGoToMarketplace,
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [draftRatings, setDraftRatings] = useState({});

  const mySessions = useMemo(() => {
    return state.sessions
      .filter((s) => s.learnerId === activeMember.id)
      .slice()
      .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
  }, [state.sessions, activeMember.id]);

  const activeCount = mySessions.filter((s) => s.status === 'Booked').length;

  const visibleSessions = useMemo(() => {
    if (statusFilter === 'All') return mySessions;
    return mySessions.filter((s) => s.status === statusFilter);
  }, [mySessions, statusFilter]);

  return (
    <section className="panel" aria-labelledby="sessions-heading">
      <div className="panel-header">
        <div>
          <h2 id="sessions-heading">My Sessions</h2>
          <p className="muted-text">
            Active bookings: <strong>{activeCount}</strong> / {MAX_ACTIVE_BOOKINGS} allowed.
            Cancel &ge;2 hours early for a full refund, or &lt;2 hours for 50% (rounded down).
          </p>
        </div>

        <div className="filter-pills" role="group" aria-label="Filter sessions by status">
          {['All', 'Booked', 'Completed', 'Cancelled'].map((status) => (
            <button
              key={status}
              type="button"
              className={`pill-btn ${statusFilter === status ? 'active' : ''}`}
              onClick={() => setStatusFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {visibleSessions.length === 0 ? (
        <div className="empty-state">
          <p>
            {mySessions.length === 0
              ? `${activeMember.name} hasn't booked any sessions yet.`
              : `No ${statusFilter.toLowerCase()} sessions found.`}
          </p>
          {mySessions.length === 0 && (
            <button type="button" className="btn btn-primary" onClick={onGoToMarketplace}>
              Browse Marketplace
            </button>
          )}
        </div>
      ) : (
        <div className="sessions-list">
          {visibleSessions.map((session) => {
            const mentor = getMemberById(state, session.mentorId);
            const refundInfo = calculateCancellationRefund(session, now);
            const chosenRating = draftRatings[session.id] ?? 5;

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
                      <span className="detail-label">Mentor</span>
                      <span>{mentor ? mentor.name : 'Unknown'}</span>
                    </div>
                    <div>
                      <span className="detail-label">Time</span>
                      <span>
                        {formatDateTime(session.startTime)} ({session.duration} min)
                      </span>
                    </div>
                    <div>
                      <span className="detail-label">Cost</span>
                      <span>
                        {session.cost} {session.cost === 1 ? 'credit' : 'credits'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="session-actions">
                  {session.status === 'Booked' && (
                    <div className="cancel-action-box">
                      <span className="refund-hint">
                        {refundInfo.isFullRefund
                          ? `Full refund: +${refundInfo.refundAmount} cr`
                          : `50% late-cancel refund: +${refundInfo.refundAmount} cr`}
                      </span>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => onCancelSession(session.id)}
                      >
                        Cancel Booking
                      </button>
                    </div>
                  )}

                  {session.status === 'Completed' && (
                    <div className="rating-box">
                      {session.rating ? (
                        <span className="rated-badge">
                          Your Rating: <strong>{session.rating} / 5 ★</strong>
                        </span>
                      ) : (
                        <div className="rating-form">
                          <span id={`rate-${session.id}`} className="control-label">
                            Rate Mentor ({chosenRating}/5 ★)
                          </span>
                          <div className="rating-controls">
                            <div
                              className="star-picker"
                              role="radiogroup"
                              aria-labelledby={`rate-${session.id}`}
                            >
                              {[1, 2, 3, 4, 5].map((val) => (
                                <button
                                  key={val}
                                  type="button"
                                  className={`star-btn ${val <= chosenRating ? 'active' : ''}`}
                                  aria-label={`${val} ${val === 1 ? 'star' : 'stars'}`}
                                  aria-pressed={chosenRating === val}
                                  onClick={() =>
                                    setDraftRatings((prev) => ({
                                      ...prev,
                                      [session.id]: val,
                                    }))
                                  }
                                >
                                  ★
                                </button>
                              ))}
                            </div>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => onRateSession(session.id, chosenRating)}
                            >
                              Submit Rating
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {session.status === 'Cancelled' && (
                    <span className="muted-text">Cancelled • Slot reopened</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
