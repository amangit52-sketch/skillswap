import React, { useMemo, useState } from 'react';
import { CATEGORIES, LEVELS } from '../data/seedData.js';
import {
  getMemberById,
  getMentorLeaderboard,
  getOfferAverageRating,
  getOpenFutureSlots,
  getRecommendedOffers,
} from '../domain/skillSwapRules.js';
import { formatDateTime } from '../utils/formatters.js';

export default function MarketplaceView({ state, activeMemberId, now, onBookSlot }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState('All');
  const [sortBy, setSortBy] = useState('rating-desc');
  const [selectedSlots, setSelectedSlots] = useState({});

  const filteredOffers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = state.offers.filter((offer) => {
      const mentor = getMemberById(state, offer.mentorId);
      const mentorName = mentor ? mentor.name.toLowerCase() : '';
      const matchesSearch =
        !query ||
        offer.title.toLowerCase().includes(query) ||
        mentorName.includes(query);

      const matchesCategory =
        categoryFilter === 'All' || offer.category === categoryFilter;
      const matchesLevel = levelFilter === 'All' || offer.level === levelFilter;

      return matchesSearch && matchesCategory && matchesLevel;
    });

    return list.slice().sort((a, b) => {
      if (sortBy === 'cost-asc') return a.cost - b.cost;
      if (sortBy === 'cost-desc') return b.cost - a.cost;
      // Default: rating high to low
      return getOfferAverageRating(b) - getOfferAverageRating(a);
    });
  }, [state, searchQuery, categoryFilter, levelFilter, sortBy]);

  function clearFilters() {
    setSearchQuery('');
    setCategoryFilter('All');
    setLevelFilter('All');
    setSortBy('rating-desc');
  }

  const recommendedOffers = useMemo(
    () => getRecommendedOffers(state, activeMemberId, now, 3),
    [state, activeMemberId, now]
  );

  const leaderboard = useMemo(() => getMentorLeaderboard(state), [state]);

  const totalOpenSlots = useMemo(
    () =>
      state.offers.reduce(
        (sum, offer) => sum + getOpenFutureSlots(offer, now).length,
        0
      ),
    [state.offers, now]
  );

  const completedTotal = useMemo(
    () => state.sessions.filter((s) => s.status === 'Completed').length,
    [state.sessions]
  );

  return (
    <div className="marketplace-stack">
      <section className="hero-strip" aria-label="Platform highlights">
        <div className="hero-strip-copy">
          <span className="hero-eyebrow">Peer Time-Credit Network</span>
          <h2 className="hero-title">Learn from peers, earn by teaching.</h2>
          <p className="hero-sub">
            Every new member starts with 10 time credits. Book 30 or 60-minute 1-on-1 sessions
            with instant conflict checks and fair 2-hour refund protection.
          </p>
        </div>
        <div className="hero-metrics">
          <div className="hero-metric">
            <strong>{state.offers.length}</strong>
            <span>Live Skills</span>
          </div>
          <div className="hero-metric">
            <strong>{totalOpenSlots}</strong>
            <span>Open Slots</span>
          </div>
          <div className="hero-metric">
            <strong>{completedTotal}</strong>
            <span>Swaps Done</span>
          </div>
        </div>
      </section>

      {recommendedOffers.length > 0 && (
        <section className="panel panel-compact" aria-labelledby="recommended-heading">
          <div className="panel-header">
            <div>
              <h2 id="recommended-heading">Recommended for You</h2>
              <p className="muted-text">
                Open offers in categories you have booked before.
              </p>
            </div>
          </div>
          <div className="recommended-grid">
            {recommendedOffers.map((offer) => {
              const mentor = getMemberById(state, offer.mentorId);
              const nextSlot = getOpenFutureSlots(offer, now)[0];
              const avgRating = getOfferAverageRating(offer);
              return (
                <div key={offer.id} className="recommended-card">
                  <div className="tag-group">
                    <span className="tag tag-category">{offer.category}</span>
                    <span className="tag tag-level">{offer.level}</span>
                  </div>
                  <h3 className="recommended-title">{offer.title}</h3>
                  <p className="muted-text small-note">
                    {mentor ? mentor.name : 'Unknown'} • {offer.duration} min • {offer.cost} cr •{' '}
                    {offer.ratingCount > 0 ? `${avgRating.toFixed(1)} ★` : 'New'}
                  </p>
                  {nextSlot && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onBookSlot(offer.id, nextSlot.id)}
                    >
                      Quick Book Next Slot ({formatDateTime(nextSlot.startTime)})
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="panel" aria-labelledby="marketplace-heading">
      <div className="panel-header">
        <div>
          <h2 id="marketplace-heading">Skill Marketplace</h2>
          <p className="muted-text">
            Browse peer sessions, pick an open future time slot, and book using time credits.
          </p>
        </div>
        <span className="count-pill">{filteredOffers.length} offers shown</span>
      </div>

      <div className="filters-bar">
        <div className="filter-field filter-search">
          <label htmlFor="market-search" className="control-label">
            Search title or mentor
          </label>
          <input
            id="market-search"
            type="search"
            className="text-input"
            placeholder="e.g. Python, Figma, Maya..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filter-field">
          <label htmlFor="market-category" className="control-label">
            Category
          </label>
          <select
            id="market-category"
            className="select-input"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="market-level" className="control-label">
            Level
          </label>
          <select
            id="market-level"
            className="select-input"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
          >
            <option value="All">All Levels</option>
            {LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="market-sort" className="control-label">
            Sort by
          </label>
          <select
            id="market-sort"
            className="select-input"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="rating-desc">Rating: High to Low</option>
            <option value="cost-asc">Cost: Low to High</option>
            <option value="cost-desc">Cost: High to Low</option>
          </select>
        </div>
      </div>

      {filteredOffers.length === 0 ? (
        <div className="empty-state">
          <p>No skill offers match your current search or filters.</p>
          <button type="button" className="btn btn-secondary" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="offers-grid">
          {filteredOffers.map((offer) => {
            const mentor = getMemberById(state, offer.mentorId);
            const avgRating = getOfferAverageRating(offer);
            const openSlots = getOpenFutureSlots(offer, now);
            const futureSlots = offer.slots
              .filter((slot) => new Date(slot.startTime).getTime() > now)
              .slice()
              .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
            const isOwnOffer = offer.mentorId === activeMemberId;
            const isFullyBooked = openSlots.length === 0;
            const chosenSlotId =
              selectedSlots[offer.id] &&
              futureSlots.some((s) => s.id === selectedSlots[offer.id])
                ? selectedSlots[offer.id]
                : openSlots[0]?.id || '';

            const catSlug = offer.category.toLowerCase();

            return (
              <article key={offer.id} className={`offer-card cat-${catSlug}`}>
                <div className="offer-card-top">
                  <div className="tag-group">
                    <span className={`tag tag-category tag-${catSlug}`}>{offer.category}</span>
                    <span className="tag tag-level">{offer.level}</span>
                  </div>
                  {isFullyBooked ? (
                    <span className="status-badge status-muted">Fully Booked</span>
                  ) : isOwnOffer ? (
                    <span className="status-badge status-info">Your Offer</span>
                  ) : (
                    <span className="status-badge status-open">
                      <span className="pulse-dot" aria-hidden="true" />
                      {openSlots.length} {openSlots.length === 1 ? 'slot' : 'slots'} open
                    </span>
                  )}
                </div>

                <h3 className="offer-title">{offer.title}</h3>
                <div className="offer-mentor-row">
                  <span className="mini-avatar" aria-hidden="true">
                    {mentor ? mentor.avatarInitials : '?'}
                  </span>
                  <div className="offer-mentor">
                    <strong>{mentor ? mentor.name : 'Unknown'}</strong>
                    {mentor?.roleLabel && (
                      <span className="mentor-sub">{mentor.roleLabel}</span>
                    )}
                  </div>
                </div>

                <dl className="offer-meta">
                  <div>
                    <dt>Duration</dt>
                    <dd>{offer.duration} min</dd>
                  </div>
                  <div>
                    <dt>Cost</dt>
                    <dd>
                      {offer.cost} {offer.cost === 1 ? 'credit' : 'credits'}
                    </dd>
                  </div>
                  <div>
                    <dt>Rating</dt>
                    <dd>
                      {offer.ratingCount > 0
                        ? `${avgRating.toFixed(1)} ★ (${offer.ratingCount})`
                        : 'No ratings yet'}
                    </dd>
                  </div>
                </dl>

                <div className="offer-booking-box">
                  {isFullyBooked ? (
                    <button type="button" className="btn btn-disabled btn-block" disabled>
                      Fully Booked
                    </button>
                  ) : (
                    <>
                      <label htmlFor={`slot-${offer.id}`} className="control-label">
                        Available Time Slot
                      </label>
                      <select
                        id={`slot-${offer.id}`}
                        className="select-input"
                        value={chosenSlotId}
                        onChange={(e) =>
                          setSelectedSlots((prev) => ({
                            ...prev,
                            [offer.id]: e.target.value,
                          }))
                        }
                      >
                        {futureSlots.map((slot) => (
                          <option key={slot.id} value={slot.id}>
                            {formatDateTime(slot.startTime)}
                            {slot.isBooked ? ' — Already Booked' : ''}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        className={`btn btn-block ${
                          isOwnOffer ? 'btn-muted-action' : 'btn-primary'
                        }`}
                        disabled={!chosenSlotId}
                        onClick={() => onBookSlot(offer.id, chosenSlotId)}
                      >
                        {isOwnOffer
                          ? 'Your Offer — Cannot Book'
                          : `Book Session (${offer.cost} ${
                              offer.cost === 1 ? 'credit' : 'credits'
                            })`}
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      </section>

      <section className="panel panel-compact" aria-labelledby="leaderboard-heading">
        <div className="panel-header">
          <div>
            <h2 id="leaderboard-heading">Top Mentors Leaderboard</h2>
            <p className="muted-text">
              Ranked by completed teaching sessions and credits earned.
            </p>
          </div>
        </div>
        <div className="leaderboard-grid">
          {leaderboard.map((entry, idx) => (
            <div key={entry.memberId} className={`leaderboard-item rank-card-${idx + 1}`}>
              <span className={`rank-badge rank-${idx + 1}`}>#{idx + 1}</span>
              <div>
                <strong>{entry.name}</strong>
                <p className="muted-text small-note">
                  {entry.completedCount} completed • +{entry.earnedCredits} cr earned •{' '}
                  {entry.avgRating > 0 ? `${entry.avgRating.toFixed(1)} ★` : 'No ratings'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
