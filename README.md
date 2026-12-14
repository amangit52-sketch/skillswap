# SkillSwap — Peer Skill Exchange & Time-Credit Platform

**Roll / Enrollment No.:** `2601040078`

SkillSwap is a responsive single-page web application where students teach what they know, learn what they need, and pay each other using time credits instead of money.

## Implemented Features

1. **Skill Marketplace**
   - 14 pre-seeded skill offers across 5 categories (`Programming`, `Design`, `Languages`, `Music`, `Productivity`) and 3 levels (`Beginner`, `Intermediate`, `Advanced`), with 30 or 60-minute durations and 1–5 credit costs.
   - Live search by title or mentor name, category and level filters, and sorting by rating or credit cost.
   - Fully booked offers display `Fully Booked` and cannot be booked; members cannot book their own offers.
   - Includes **Recommended for You** suggestions based on previously booked categories and a **Top Mentors Leaderboard**.

2. **Credit Wallet & Ledger**
   - Every member starts with 10 credits (`INITIAL` entry).
   - Current balance is computed directly as the sum of the member's dated ledger entries (`INITIAL`, `BOOKING`, `REFUND`, `EARNING`), guaranteeing 100% reconciliation.
   - Includes **Export CSV** to download the active member's ledger.

3. **Session Booking & Validation**
   - Validates all 5 rules before mutating state: sufficient credits, future & available slot, max 3 active (`Booked`) sessions per learner, no overlapping active sessions, and no self-booking.
   - Deducts credits immediately, generates a unique booking ID (`BK-...`), and records a ledger entry.

4. **My Sessions (Cancellation & Ratings)**
   - Tracks `Booked`, `Completed`, and `Cancelled` sessions with status filters.
   - Enforces the 2-hour cancellation refund policy: 100% refund at or above 2 hours before start; 50% rounded down (`Math.floor`) under 2 hours; reopens the slot and records the refund in the ledger.
   - Allows rating a `Completed` session once (1–5 stars) and updates the offer's average rating.

5. **Mentor Desk**
   - Validated offer creation form (title, category, level, duration, 1–5 credit cost, and at least one future time slot).
   - Lists incoming bookings sorted by start time and enforces completion only after the session's start time (`Booked` -> `Completed`), crediting the mentor's wallet on completion.

6. **Persistence & Controls**
   - All offers, bookings, ratings, ledger entries, active member selection, and dark/light theme preference persist across page refreshes via `localStorage`.
   - Includes a **Reset Demo** button to restore the starting sample data and an active demo member switcher in the header.

## Running & Testing Locally

```bash
npm install
npm test
npm run dev
npm run build
```

## Architecture Note

All business rules live in pure functions inside `src/domain/skillSwapRules.js` using validate-before-mutate transitions, ensuring wallet balances, ledger entries, session statuses, and slot availability stay strictly synchronized.
