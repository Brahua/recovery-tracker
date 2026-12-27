# Development guide

Commands, environments and working notes. For what the product is, see the [README](../README.md).

## Commands

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm test
npm run test:validation
npm run test:recovery
npm run e2e
```

## Environments

There is a single hosted environment: **production**.

- App: https://recovery.brahua.com (Vercel project `brahua-lab/recovery-tracker`)
- Supabase: one hosted project (formerly `recovery-tracker-staging`; promoted to production on 2026-09-30, see `docs/decisions/ADR-004-promote-staging-to-production.md`)
- Google OAuth is the only sign-in provider in production (email and anonymous sign-ins are off). Anonymous sign-in is only enabled in local Supabase for Playwright.
- Security headers on every route (`next.config.ts`); scripts and Playwright refuse to write to the production database (`scripts/check-db-target.mjs`).
- ⏰ The CI Supabase token (`SUPABASE_ACCESS_TOKEN`) expires around 2027-09-30; renew it in early September 2027 (`docs/deployment.md` → "Vencimientos y renovaciones").

Trunk-based workflow: short branches and PRs against `main`; every push to `main` runs CI and, only if every check passes, migrates Supabase and deploys to production. Details: `docs/deployment.md`.

E2E always run against a throwaway local Supabase (in CI), never production. On the owner's PC Docker, `next build` and E2E are avoided (see `AGENTS.md`); visual checks use `npm run dev` against production only when asked, without creating test data.

Detailed guide: `docs/setup/supabase-cloud-step-by-step.md`

## Remote Supabase Commands

```bash
npm run supabase:login
npm run supabase:link
npm run supabase:push:dry
npm run supabase:push:linked
```

## Playwright E2E

Run the current critical flow regression suite:

```bash
npm run e2e
```

Useful focused commands:

```bash
npm run e2e:auth
npm run e2e:critical
npm run test:validation
npm run test:recovery
```

In development, the Playwright setup authenticates through a Supabase anonymous user for testing. This keeps real Auth + RLS behavior while avoiding Google OAuth automation failures.

## Local Supabase CLI

```bash
npm run supabase:start
npm run supabase:status
npm run supabase:env:local
npm run supabase:reset
npm run supabase:types
npm run supabase:stop
```

Notes:

- Local Supabase (Docker) is what CI uses for E2E. Locally it needs Docker, which is avoided on the owner's PC unless asked.
- `supabase/config.toml` is already initialized for this repo.
- `supabase/seed.sql` is intentionally empty so resets work now and can be expanded later.
- For local Google OAuth, also fill `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`.
- Pointing `.env.local` at the hosted project means writing real production data; do it only on purpose, and never run E2E that way.
- Detailed setup notes: `docs/setup/supabase-setup.md`

## Project Docs

- Quick project recap (start here): `RECAP.md`
- Product direction: `docs/ideas/recovery-ritual.md`
- Backlog (done, pending and parked; verified against the code on 2026-10-01): `docs/ideas/recovery-ritual-backlog.md`
- MVP spec: `docs/specs/recovery-ritual-mvp-spec.md`
- UX redesign spec and Claude Design prompt pack: `docs/specs/recovery-ritual-ux-redesign-spec.md`
- Implemented Claude Design inventory and recorded deviations: `docs/design/claude-design-reference.md`
- Current handoff (read first when resuming): `docs/HANDOFF.md`; older handoffs in `docs/archive/handoffs/`
- Exercise catalog spec: `docs/specs/exercise-catalog-spec.md`
- Routines spec: `docs/specs/routines-spec.md`
- Deployment and migration workflow: `docs/deployment.md`
- Implementation plan: `tasks/plan.md`
- Task list: `tasks/todo.md`

## Documentation Practice

Project docs should be updated whenever:

- a task is completed
- acceptance or verification status changes
- setup or workflow changes
- a new testing path becomes part of the normal flow
