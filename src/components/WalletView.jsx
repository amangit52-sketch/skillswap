import React from 'react';
import { STARTING_CREDITS } from '../data/seedData.js';
import { getMemberBalance, getMemberLedger } from '../domain/skillSwapRules.js';
import { formatDateTime } from '../utils/formatters.js';

const TYPE_LABELS = {
  INITIAL: 'Starting Grant',
  BOOKING: 'Session Booking',
  REFUND: 'Cancellation Refund',
  EARNING: 'Mentor Earning',
};

export default function WalletView({ state, activeMember }) {
  const balance = getMemberBalance(state, activeMember.id);
  const entries = getMemberLedger(state, activeMember.id);

  const totalEarned = entries
    .filter((e) => e.type === 'EARNING')
    .reduce((sum, e) => sum + e.amount, 0);

  const totalSpent = entries
    .filter((e) => e.type === 'BOOKING')
    .reduce((sum, e) => sum + Math.abs(e.amount), 0);

  const totalRefunded = entries
    .filter((e) => e.type === 'REFUND')
    .reduce((sum, e) => sum + e.amount, 0);

  const netTransactions = balance - STARTING_CREDITS;

  function handleExportCsv() {
    const header = ['Ledger ID', 'Date', 'Type', 'Session ID', 'Description', 'Amount'];
    const rows = entries.map((entry) => [
      entry.id,
      entry.createdAt,
      entry.type,
      entry.sessionId || '',
      entry.description,
      String(entry.amount),
    ]);
    const csv = [header, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `skillswap-ledger-${activeMember.id}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <section className="panel" aria-labelledby="wallet-heading">
      <div className="panel-header">
        <div>
          <h2 id="wallet-heading">{activeMember.name}’s Wallet & Ledger</h2>
          <p className="muted-text">
            Every member starts with {STARTING_CREDITS} credits. Balance equals {STARTING_CREDITS}{' '}
            + net ledger activity ({netTransactions >= 0 ? `+${netTransactions}` : netTransactions})
            = <strong>{balance} credits</strong>.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleExportCsv}
          disabled={entries.length === 0}
        >
          Export CSV
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card stat-highlight">
          <span className="stat-label">Current Balance</span>
          <strong className="stat-value">{balance} credits</strong>
          <span className="stat-note">Matches sum of {entries.length} ledger entries</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Mentor Earnings</span>
          <strong className="stat-value">+{totalEarned} credits</strong>
          <span className="stat-note">Credited upon session completion</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Bookings Spent</span>
          <strong className="stat-value">-{totalSpent} credits</strong>
          <span className="stat-note">Deducted immediately on booking</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Refunds Received</span>
          <strong className="stat-value">+{totalRefunded} credits</strong>
          <span className="stat-note">100% (&ge;2h) or 50% (&lt;2h)</span>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="empty-state">
          <p>No wallet transactions recorded yet.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date &amp; Time</th>
                <th>Type</th>
                <th>Session ID</th>
                <th>Description</th>
                <th className="align-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td>{formatDateTime(entry.createdAt)}</td>
                  <td>
                    <span className={`ledger-type ledger-${entry.type.toLowerCase()}`}>
                      {TYPE_LABELS[entry.type] || entry.type}
                    </span>
                  </td>
                  <td>
                    {entry.sessionId ? (
                      <code className="id-chip">{entry.sessionId}</code>
                    ) : (
                      <span className="muted-text">—</span>
                    )}
                  </td>
                  <td>{entry.description}</td>
                  <td className="align-right">
                    <span
                      className={`amount-text ${
                        entry.amount > 0
                          ? 'amount-pos'
                          : entry.amount < 0
                            ? 'amount-neg'
                            : 'amount-zero'
                      }`}
                    >
                      {entry.amount > 0 ? `+${entry.amount}` : entry.amount}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
