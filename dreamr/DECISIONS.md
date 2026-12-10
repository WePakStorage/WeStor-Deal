# Decisions and known limits

## Where this lives
Dreamr is in `dreamr/` inside a repository that holds an unrelated product. It's fully self-contained (own `package.json`, config and lockfile), and the parent project's TypeScript and ESLint configs ignore it. It should move to its own repository before launch.

## Two storage modes
Local mode (no keys) keeps everything in localStorage, so the app is usable and testable without any backend. Cloud mode uses Supabase with row-level security on every user table. Both implement the same `Store` interface, and row fields are named exactly like the Postgres columns, so there's no mapping layer. The client loads a user's data once and updates optimistically; a failed write rolls back and shows a toast.

## Dream Score
- Train 35, Recover 35, Grow 30, against the user's own plan.
- Planned rest days and marked rest days earn full training points. Rest is part of training.
- Sleep earns credit linearly from half the goal (0) to the goal (full). Sleeping past the goal adds nothing.
- Habits: share of today's scheduled habits completed, with partial credit for count/duration habits.
- Missing data is never failure. A past day with nothing logged has no score at all, not a low one. Pillars not yet logged today are left out and the score is marked provisional.
- The score is recalculated from the logs every time. `dream_scores` keeps a daily snapshot only for history and export.
- Bands: 90+ Locked In, 75–89 Building Momentum, 60–74 Making Progress, 40–59 Room to Grow, under 40 Fresh Start.

## Honest by design
- No testimonials, user counts, ratings or invented stats. Landing-page previews are labeled "Example".
- No sleep stages, HRV or device data. Sleep is what the user logs. The Recover page says so.
- Wearable integrations are listed as "Not available yet". Nothing pretends to connect.
- The coach only runs with a real API key. It receives numbers from the last 14 days, never journal text or notes, and is told it's not a doctor.
- Pro can't be bought until Stripe is configured; subscription state is written only by the server from verified webhooks, and plan limits are also enforced in the database.
- Every reminder starts off. Users opt in, and quiet hours are respected.
- Share cards are made on the device with only the items the user switches on; sleep is off by default.

## Not built yet (needs outside setup or more work)
- **Push / email reminders while the app is closed.** Reminders today are in-app and browser notifications while Dreamr is open. Background delivery needs a push service (web push keys + a scheduled sender) or an email provider. The `notifications` table is ready for it.
- **Wearables and health platforms** (Apple Health, Google Health Connect, Garmin, Oura, etc.). These need native apps or partner API access.
- **Native mobile apps.** This is a responsive web app; it's built mobile-first but isn't in an app store.
- **Moving local data into an account.** Local-mode data can be exported as JSON but isn't imported automatically on sign-up.
- **Rate limiting for the coach** is per server instance (20/hour). Use a shared store (e.g. Redis) when running more than one instance.
- **Legal pages** are drafts and say so. They need review before launch.
