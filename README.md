# Lucid Care Learning Platform

Internal microlearning platform for the Lucid Motors Customer Care team. Daily 3–7 minute sessions, SM-2 spaced repetition, scenario-based simulations, manager heat map across six product domains.

**Authoritative spec:** [`../docs/01-master-spec.md`](../docs/01-master-spec.md). Treat it as binding; this README only describes the implementation.

---

## Stack

- Next.js 16 (App Router, Turbopack)
- React 19, TypeScript strict
- Tailwind v4 + shadcn/ui (Lucid editorial palette overrides default tokens)
- Cormorant Garamond (display) + Inter Tight (UI), via `next/font/google`
- Supabase (Postgres + magic-link auth + row-level security)
- Zod for content validation
- Vitest for unit tests
- Netlify for deploy

---

## Local development

Prerequisites: Node 20+, pnpm, git.

```bash
pnpm install
cp .env.example .env.local           # paste in Supabase keys
pnpm dev                              # http://localhost:3000
```

Without Supabase env vars set, the proxy/auth layer no-ops and the app runs in a content-only mode (the homepage renders, login attempts will fail).

### Environment variables

| Variable | Where it's used |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser + server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser + server |
| `SUPABASE_SERVICE_ROLE_KEY` | Build-time content sync only — **never** exposed to the client |

### Useful scripts

```bash
pnpm dev            # dev server with Turbopack
pnpm build          # validate content + production build
pnpm test           # run vitest once
pnpm test:watch     # vitest in watch mode
pnpm sync:content   # validate content files (and sync to Supabase if env is set)
pnpm lint
```

---

## Architecture overview

| Layer | Lives in |
| --- | --- |
| Editable content (questions, scenarios, lessons, reference) | `content/` — JSON + MDX, source of truth |
| Validation schemas | `lib/schemas/` — Zod, runtime-checked |
| Pure business logic | `lib/spaced-rep.ts`, `lib/quiz-selector.ts`, `lib/mastery.ts`, `lib/heatmap.ts` |
| Supabase clients | `lib/supabase/` — browser, server, proxy variants |
| Auth gate | `proxy.ts` (Next 16's renamed Middleware) |
| Build-time DB sync | `scripts/sync-content.ts` — runs as part of `pnpm build` |
| SQL migrations | `supabase/migrations/` — apply via the Supabase SQL editor |

State (responses, mastery, sessions, manager notes) lives in Supabase. Content lives in the repo. The build script reads content files and upserts them into the database on every deploy.

---

## Deploying

GitHub → Netlify auto-deploy on push to `main`. Build command: `pnpm build`. Publish directory: `.next`.

Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` in the Netlify dashboard's environment settings (not in the repo).

First-time database setup: in the Supabase SQL editor, run `supabase/migrations/0001_initial_schema.sql`, then `supabase/seed.sql`.

---

## Authoring content

See [CONTRIBUTING.md](./CONTRIBUTING.md). The short version:

- Add a question → drop a JSON object into the right file in `content/questions/`
- Add a scenario → new file in `content/scenarios/`
- Add a lesson → new MDX file in `content/lessons/`
- `pnpm sync:content` validates everything before commit
- Push the change; Netlify rebuilds; the database picks up the new content automatically
