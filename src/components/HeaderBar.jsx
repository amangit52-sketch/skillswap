import React from 'react';
import { getMemberBalance } from '../domain/skillSwapRules.js';

export default function HeaderBar({
  state,
  activeMember,
  theme,
  onToggleTheme,
  onSelectMember,
  onResetDemo,
}) {
  const activeBalance = getMemberBalance(state, activeMember.id);

  return (
    <header className="site-header">
      <div className="header-glow" aria-hidden="true" />
      <div className="container header-inner">
        <div className="header-top-row">
          <div className="brand-block">
            <div className="brand-mark" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m16 3 4 4-4 4" />
                <path d="M20 7H4" />
                <path d="m8 21-4-4 4-4" />
                <path d="M4 17h16" />
              </svg>
            </div>
            <div>
              <div className="brand-title-row">
                <h1 className="brand-title">SkillSwap</h1>
                <span className="brand-tag">Time-Credit Exchange</span>
              </div>
              <p className="brand-subtitle">Teach one hour. Learn one hour. Keep every credit honest.</p>
            </div>
          </div>

          <div className="enrollment-badge" aria-label="Roll and Enrollment Number 2601040078">
            <span className="enrollment-label">Roll / Enrollment No.</span>
            <strong className="enrollment-value">2601040078</strong>
          </div>
        </div>

        <div className="header-controls-row">
          <div className="member-switcher">
            <label htmlFor="member-select" className="control-label">
              Active Demo Member
            </label>
            <div className="member-select-wrap">
              <span className="member-avatar" aria-hidden="true">
                {activeMember.avatarInitials}
              </span>
              <select
                id="member-select"
                className="select-input"
                value={activeMember.id}
                onChange={(e) => onSelectMember(e.target.value)}
              >
                {state.members.map((member) => {
                  const bal = getMemberBalance(state, member.id);
                  return (
                    <option key={member.id} value={member.id}>
                      {member.name} ({bal} {bal === 1 ? 'credit' : 'credits'})
                    </option>
                  );
                })}
              </select>
              <span className="member-role-pill">{activeMember.roleLabel}</span>
            </div>
          </div>

          <div className="header-right-actions">
            <div className="balance-pill" title="Current wallet balance">
              <span className="balance-dot" aria-hidden="true" />
              <span className="balance-pill-label">Balance:</span>
              <strong>{activeBalance} credits</strong>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? '☀ Light' : '☾ Dark'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onResetDemo}
            >
              ↺ Reset Demo
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
