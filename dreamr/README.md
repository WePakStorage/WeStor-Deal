# Dreamr

**Dream big. Show up daily.** A personal performance and lifestyle app: workouts (Train), sleep (Recover), habits (Grow), a transparent daily Dream Score, check-ins, progress analytics, goals, challenges, achievements and a weekly review.

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Supabase · Stripe · Anthropic API.

## Run it

```bash
cd dreamr
npm install
npm run dev          # http://localhost:3000
```

With no environment variables, Dreamr runs in **local mode**: no accounts, everything saved in this browser's localStorage. Every feature works except the AI coach and paid plans. A banner in the app says so.

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

## Turning on the real services

Copy `.env.example` to `.env.local`. Each service stays off until its keys are set.

| Service | What it unlocks | What you need to do |
|---|---|---|
| **Supabase** | Accounts, email/password sign-in, password reset, cloud sync across devices | Create a project. Run `supabase/migrations/0001_dreamr.sql` (SQL editor or `supabase db push`). Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. In Auth → URL configuration add `<site>/auth/callback` as a redirect URL. |
| **Google / Apple sign-in** | Social sign-in buttons | Enable the provider in Supabase Auth (needs Google Cloud / Apple Developer credentials), then set `NEXT_PUBLIC_AUTH_GOOGLE` / `NEXT_PUBLIC_AUTH_APPLE=true`. |
| **Stripe** | Dreamr Pro ($7.99/mo, $59.99/yr by default) | Create two recurring prices. Set `STRIPE_SECRET_KEY`, `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_YEARLY`. Add a webhook to `<site>/api/billing/webhook` for `checkout.session.completed` and `customer.subscription.*`, set `STRIPE_WEBHOOK_SECRET`. Enable the customer portal. Test in Stripe test mode, then set `NEXT_PUBLIC_BILLING_ENABLED=true`. |
| **Anthropic** | Dreamr Coach | Set `ANTHROPIC_API_KEY`. Needs cloud mode; Pro-only when billing is on. |

Until billing is enabled, the Membership page shows Pro as "coming soon" and no payment is collected.

## Testing the database

The migration was tested on plain Postgres 16 with a stand-in for Supabase's `auth` schema:

```bash
psql -f supabase/tests/local-stub.sql -f supabase/migrations/0001_dreamr.sql -f supabase/tests/rls-smoke.sql
```

It checks that users can't read or write each other's rows, can't grant themselves Pro, hit plan limits on the free tier, and that deleting a user removes all their data.

## Layout

```
app/                  routes: landing, auth, onboarding, /app/* (the product), /api/* (coach, billing, account)
components/app/       app shell, data provider, shared feature components
components/ui/        primitives, charts, rings, sheets, toasts
lib/domain/           pure logic: score, habits, sleep, workouts, challenges, achievements, weekly report
lib/store/            storage: local (browser) and cloud (Supabase), one interface
supabase/migrations/  schema, row-level security, plan-limit triggers
tests/                unit tests for the domain logic
```

See `DECISIONS.md` for how the Dream Score works, what's honest-by-design, and what is not built yet.
