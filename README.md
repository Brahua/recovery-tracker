# Recovery Ritual

A mobile-first app, in Spanish, for tracking injury rehab: what you did, how your body responded, and what to tell your physio.

**[Open the app](https://recovery.brahua.com)** and choose **Modo demo** to explore it with sample patients. Personal accounts are invite-only.

![Recovery Ritual landing page](docs/images/landing.jpg)

## The problem

Rehab symptoms change from day to day, so it is hard to tell whether you are improving, which exercises irritate the injury, or what to report at the next appointment. I started this app during my own knee rehab to replace guesswork with a short daily record. It now supports other injuries too.

## What it does

- **Sessions:** exercises with individual sets, pain, and the treatments applied by the physio.
- **Morning check-in:** sleep, pain, stiffness and any rebound from the day before.
- **History:** every record by day, with editing.
- **Insights:** trends in pain, load, sleep and exercises.
- **Report:** a summary to bring to a medical appointment.
- **Installable PWA:** push reminders and an offline page.

It does not replace medical advice.

## Stack

| Layer | Technology |
|---|---|
| App | Next.js 16 (App Router, Server Actions), React 19, TypeScript |
| UI | Tailwind CSS 4 and a token-based design system |
| Data and auth | Supabase: Postgres with row-level security, Google OAuth |
| Validation | Zod |
| Testing | Vitest, Playwright, axe, pgTAP |
| Delivery | GitHub Actions, Vercel |

## Engineering decisions

- **Security lives in the database.** Row-level security isolates each account, and a Postgres hook enforces invite-only sign-up ([ADR-005](docs/decisions/ADR-005-invite-only-access.md)).
- **No separate API.** Server components read through a repository, and pure, tested view-models prepare the data ([ADR-001](docs/decisions/ADR-001-use-supabase-direct-for-mvp-persistence.md)).
- **Additive migrations.** New detail is stored without rewriting existing health records ([ADR-003](docs/decisions/ADR-003-store-individual-exercise-sets-additively.md)).
- **Checks gate every deploy.** Production is migrated and deployed only after all CI checks pass. End-to-end tests use a disposable local database.

## Run it locally

Requires Node 24 and a Supabase project, local or hosted.

```bash
npm install
cp .env.example .env.local   # fill in your Supabase values
npm run dev
```

Run the unit tests with `npm test`. See the [development guide](docs/development.md) for Supabase setup, end-to-end tests and deployment.

## More documentation

- [Project recap](RECAP.md) (Spanish)
- [Architecture decisions](docs/decisions/)
- [Changelog](CHANGELOG.md)
