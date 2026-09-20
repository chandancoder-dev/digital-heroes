Digital Heroes

A full-stack golf performance, charity, and monthly prize-draw platform designed to combine sports participation, charitable giving, and reward-based engagement.

Overview

Digital Heroes is a subscription-driven web application that combines golf performance tracking, charity fundraising, and a monthly draw-based reward system.

Users can subscribe to the platform, enter their latest Stableford golf scores, select a charity and contribution percentage, participate in monthly prize draws, and manage their winnings.

Administrators have dedicated controls for managing users, subscriptions, golf scores, charities, draws, winners, payouts, and platform analytics.

The platform is designed with a modern, emotion-driven interface focused on charitable impact rather than traditional golf website aesthetics.

How It Works

The platform follows the following flow:

1. Subscription — users choose a monthly or yearly subscription plan.
2. Charity Selection — users select a charity and choose their contribution percentage, with a minimum contribution of 10%.
3. Score Management — users enter their latest Stableford golf scores, with only the latest five scores retained.
4. Monthly Draw — eligible subscribers participate in monthly prize draws.
5. Prize Calculation — winning tiers are calculated according to the defined prize-pool distribution.
6. Winner Verification — winners upload proof of their golf scores for administrator review.
7. Payout — approved winners move from pending to paid status.

Key Capabilities

User

- User registration and authentication.
- Monthly and yearly subscription plans.
- Stableford score entry and management.
- Latest five-score rolling system.
- Score editing and deletion.
- Charity selection.
- Configurable charity contribution percentage.
- Monthly draw participation.
- Draw and participation history.
- Winnings overview.
- Winner proof submission.
- Subscription and payment status.

Charity

- Charity directory.
- Charity search and filtering.
- Charity profiles.
- Charity descriptions and images.
- Upcoming charity events.
- Featured charity section.
- Contribution tracking.
- Independent donation support.

Draw & Rewards

- Monthly prize draws.
- Random draw mode.
- Algorithmic draw mode.
- Draw simulation before publishing.
- 3-number, 4-number, and 5-number matching.
- Automatic prize-pool calculation.
- Multiple-winner prize splitting.
- 5-number jackpot rollover.

Administration

- User management.
- Subscription management.
- Golf score management.
- Draw configuration.
- Draw simulation.
- Draw result publishing.
- Charity management.
- Winner verification.
- Payout tracking.
- Reports and analytics.

Prize Pool Logic

The prize pool is distributed across three matching tiers:

| Match Type | Prize Pool Share | Rollover |
|------------|------------------:|----------|
| 5-Number Match | 40% | Yes |
| 4-Number Match | 35% | No |
| 3-Number Match | 25% | No |

The 5-number jackpot carries forward when there are no eligible winners. When multiple winners exist within the same tier, the prize for that tier is divided equally among them.

Score Management

Users enter their golf scores using Stableford scoring.

Score rules:

- Score range: 1–45.
- Every score requires a date.
- Only one score is permitted per date.
- Users can edit or delete existing scores.
- Only the latest five scores are retained.
- Adding a new score beyond five automatically removes the oldest stored score.
- Scores are displayed in reverse chronological order.

Winner Verification

Winner verification follows a controlled workflow:

```text
Winner
   ↓
Upload Score Proof
   ↓
Admin Review
   ↓
Approve / Reject
   ↓
Payment Status
   ↓
Pending → Paid



## Project Structure

```text
digital-heroes/
├── client/                         React + Vite frontend
│   └── src/
│       ├── components/             Reusable UI components
│       ├── pages/                  Route-level pages
│       ├── layouts/                User and admin layouts
│       ├── services/               API and external service clients
│       ├── hooks/                  Custom React hooks
│       ├── context/                Application context
│       ├── utils/                  Utility functions
│       └── assets/                 Images and static assets
│
├── server/                         Node.js + Express backend
│   └── src/
│       ├── config/                 Environment and service configuration
│       ├── routes/                 API route definitions
│       ├── controllers/            Request handlers
│       ├── services/               Application business logic
│       ├── middleware/             Authentication and validation
│       ├── utils/                  Backend utility functions
│       └── server.js               Server entry point
│
├── README.md                       Project documentation
├── .gitignore                      Git ignored files
