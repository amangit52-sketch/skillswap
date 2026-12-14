import React, { useEffect, useState } from 'react';
import HeaderBar from './components/HeaderBar.jsx';
import MarketplaceView from './components/MarketplaceView.jsx';
import MentorDeskView from './components/MentorDeskView.jsx';
import MySessionsView from './components/MySessionsView.jsx';
import WalletView from './components/WalletView.jsx';
import {
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  getMemberBalance,
  getMemberById,
  rateSession,
} from './domain/skillSwapRules.js';
import { loadAppState, resetAppState, saveAppState } from './storage/localStore.js';

const THEME_STORAGE_KEY = 'skillswap_theme_v1';

const TAB_ICONS = {
  marketplace: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  ),
  sessions: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  ),
  wallet: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
      <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
    </svg>
  ),
  mentor: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  ),
};

const TABS = [
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'sessions', label: 'My Sessions' },
  { id: 'wallet', label: 'Wallet' },
  { id: 'mentor', label: 'Mentor Desk' },
];

export default function App() {
  const [state, setState] = useState(() => loadAppState());
  const [activeTab, setActiveTab] = useState('marketplace');
  const [feedback, setFeedback] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [theme, setTheme] = useState(() => {
    try {
      return window.localStorage.getItem(THEME_STORAGE_KEY) || 'light';
    } catch {
      return 'light';
    }
  });

  // Persist every valid state transition to localStorage
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Apply and persist theme choice
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  // Refresh the clock every 30 seconds so time-gated UI (e.g., Mentor completion) stays current
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const activeMember =
    getMemberById(state, state.activeMemberId) || state.members[0];

  function showNotice(type, text) {
    setFeedback({ type, text });
  }

  function getLatestStateForTab() {
    const persisted = loadAppState();
    return { ...persisted, activeMemberId: activeMember.id };
  }

  function handleSelectMember(memberId) {
    const member = getMemberById(state, memberId);
    if (!member) return;
    setState((prev) => ({ ...prev, activeMemberId: memberId }));
    showNotice('success', `Switched active member to ${member.name}.`);
  }

  function handleToggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  function handleResetDemo() {
    const fresh = resetAppState();
    setState(fresh);
    setNow(Date.now());
    showNotice('success', 'Demo data restored to original sample state.');
  }

  function handleBookSlot(offerId, slotId) {
    const currentNow = Date.now();
    setNow(currentNow);
    const latestState = getLatestStateForTab();
    const result = bookSession(
      latestState,
      { learnerId: activeMember.id, offerId, slotId },
      currentNow
    );

    if (!result.ok) {
      setState(latestState);
      showNotice('error', result.error);
      return;
    }

    setState(result.state);
    showNotice(
      'success',
      `Session booked! Booking ID: ${result.bookingId} (${result.session.cost} credits deducted).`
    );
  }

  function handleCancelSession(sessionId) {
    const currentNow = Date.now();
    setNow(currentNow);
    const latestState = getLatestStateForTab();
    const result = cancelSession(
      latestState,
      { memberId: activeMember.id, sessionId },
      currentNow
    );

    if (!result.ok) {
      setState(latestState);
      showNotice('error', result.error);
      return;
    }

    setState(result.state);
    const refundMsg =
      result.refundAmount > 0
        ? `${result.refundAmount} ${result.refundAmount === 1 ? 'credit' : 'credits'} refunded`
        : '0 credits refunded';
    showNotice(
      'success',
      `Booking ${sessionId} cancelled (${refundMsg}) and slot reopened.`
    );
  }

  function handleCompleteSession(sessionId) {
    const currentNow = Date.now();
    setNow(currentNow);
    const latestState = getLatestStateForTab();
    const result = completeSession(
      latestState,
      { mentorId: activeMember.id, sessionId },
      currentNow
    );

    if (!result.ok) {
      setState(latestState);
      showNotice('error', result.error);
      return;
    }

    setState(result.state);
    showNotice(
      'success',
      `Session ${sessionId} marked Completed! You earned +${result.earnedCredits} credits.`
    );
  }

  function handleRateSession(sessionId, rating) {
    const currentNow = Date.now();
    setNow(currentNow);
    const latestState = getLatestStateForTab();
    const result = rateSession(
      latestState,
      { learnerId: activeMember.id, sessionId, rating },
      currentNow
    );

    if (!result.ok) {
      setState(latestState);
      showNotice('error', result.error);
      return;
    }

    setState(result.state);
    showNotice(
      'success',
      `Thank you! Rated session ${sessionId} with ${result.rating} / 5 ★.`
    );
  }

  function handleCreateOffer(payload) {
    const currentNow = Date.now();
    setNow(currentNow);
    const latestState = getLatestStateForTab();
    const result = createOffer(
      latestState,
      { ...payload, mentorId: activeMember.id },
      currentNow
    );

    if (!result.ok) {
      setState(latestState);
      showNotice('error', result.error);
      return result;
    }

    setState(result.state);
    showNotice('success', `Published new offer "${result.offer.title}".`);
    return result;
  }

  const activeBookingsCount = state.sessions.filter(
    (s) => s.learnerId === activeMember.id && s.status === 'Booked'
  ).length;

  const pendingMentorCount = state.sessions.filter(
    (s) => s.mentorId === activeMember.id && s.status === 'Booked'
  ).length;

  const activeBalance = getMemberBalance(state, activeMember.id);

  function getTabBadge(tabId) {
    if (tabId === 'marketplace') return String(state.offers.length);
    if (tabId === 'sessions') return String(activeBookingsCount);
    if (tabId === 'wallet') return `${activeBalance} cr`;
    if (tabId === 'mentor') return String(pendingMentorCount);
    return null;
  }

  return (
    <div className="app-shell">
      <HeaderBar
        state={state}
        activeMember={activeMember}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onSelectMember={handleSelectMember}
        onResetDemo={handleResetDemo}
      />

      <nav className="tab-nav" aria-label="Primary sections">
        <div className="container tab-nav-inner">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {TAB_ICONS[tab.id]}
              <span>{tab.label}</span>
              <span className="tab-badge">{getTabBadge(tab.id)}</span>
            </button>
          ))}
        </div>
      </nav>

      <main className="container main-content">
        {feedback && (
          <div
            className={`feedback-banner feedback-${feedback.type}`}
            role={feedback.type === 'error' ? 'alert' : 'status'}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              className="banner-close"
              aria-label="Dismiss message"
              onClick={() => setFeedback(null)}
            >
              ×
            </button>
          </div>
        )}

        {activeTab === 'marketplace' && (
          <MarketplaceView
            state={state}
            activeMemberId={activeMember.id}
            now={now}
            onBookSlot={handleBookSlot}
          />
        )}

        {activeTab === 'sessions' && (
          <MySessionsView
            state={state}
            activeMember={activeMember}
            now={now}
            onCancelSession={handleCancelSession}
            onRateSession={handleRateSession}
            onGoToMarketplace={() => setActiveTab('marketplace')}
          />
        )}

        {activeTab === 'wallet' && (
          <WalletView state={state} activeMember={activeMember} />
        )}

        {activeTab === 'mentor' && (
          <MentorDeskView
            state={state}
            activeMember={activeMember}
            now={now}
            onCreateOffer={handleCreateOffer}
            onCompleteSession={handleCompleteSession}
          />
        )}
      </main>
    </div>
  );
}
