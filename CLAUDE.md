# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Current State

**This is a pre-implementation repository.** No code has been scaffolded yet — only finalized planning documents exist. The next task is to execute Phase 1 (see `claude_handoff.md`), which bootstraps the monorepo from scratch. Until then, the three markdown files are the source of truth:

- `system_architecture.md` — Mermaid diagrams for deployment, the image/document analysis flows, the spaced-repetition learning flow, the full ERD, and the microservice topology. **Read the ERD here before writing the Prisma schema** — table/column names and relationships are already decided.
- `implementation_plan.md` — Phase 1 scope and the rationale behind each architectural decision (in Vietnamese; the user is Vietnamese-speaking).
- `claude_handoff.md` — the step-by-step Phase 1 task list and the strict non-functional requirements that are non-negotiable.

## Project

AI-Powered English Learning Platform. Users upload images / PDF / DOCX / PPTX; Google Gemini (Vision + Text) extracts vocabulary (word, IPA, stress, part of speech, Vietnamese meaning, example, CEFR level). The app generates flashcards and schedules reviews via an **SM-2 spaced-repetition** algorithm (review intervals Day 1 → 3 → 7 → 15 → 30).

## Architecture

Event-driven **microservices** behind a single **API Gateway**, designed to run entirely on free-tier services.

- **Monorepo:** Turborepo + pnpm workspaces. Apps live under `apps/`, shared code under `packages/`.
- **Frontend** (`apps/frontend`): Next.js 15 App Router, TypeScript, TailwindCSS, Shadcn UI, Zustand (global state), React Query (server cache).
- **API Gateway** (`apps/api-gateway`): NestJS. The only externally-exposed service. Owns rate limiting, auth checks, routing, and a global Redis caching layer.
- **Microservices** (NestJS, REST + events): Auth (JWT/OAuth), Upload (R2 + file parsing), AI (Gemini), Learning (vocab/topics/flashcards), Quiz, Spaced-Repetition (SM-2), Notification.
- **Shared DB package** (`packages/database`): Prisma ORM + schema. In the microservices model, tables are logically isolated per service (e.g. `users` → Auth, `vocabularies` → Learning).
- **Infra:** PostgreSQL (Aiven/Neon), Redis (Upstash — doubles as cache **and** Pub/Sub message broker), Cloudflare R2 (S3-compatible object storage), Gemini API. Frontend deploys to Vercel; backend to Railway/Render.

### How a request flows

Frontend → API Gateway → routed to a service. Heavy work is async: Upload Service stores the file and **publishes** an event (`FileUploaded` / `TextExtracted`) to the Redis broker → AI Service **consumes** it, calls Gemini, then hands results to the Learning Service to persist. Results return to the client via response or WebSocket. Inter-service communication is event/Pub-Sub first, not synchronous chains.

## Non-Negotiable Constraints

These are explicit, repeated user requirements — treat them as hard rules, not suggestions:

- **File uploads MUST stream.** Pipe data Client → Gateway → Upload Service → R2 using Node streams. Never buffer a whole file into RAM (memory-leak prevention). This is the single most-emphasized backend requirement.
- **Security at the Gateway from day one:** `@nestjs/throttler` (rate limiting / anti-spam) + `helmet` (HTTP security headers). Network-level DDoS protection is handled externally via Cloudflare DNS.
- **DB performance:** add Prisma `@@index` on frequently-queried columns (notably `word`, `user_id`) from the start. Assume connection pooling (PgBouncer / Aiven / Neon pooler) in production.
- **Frontend smoothness:** maximize React Server Components to shrink the client bundle; strict `useEffect` cleanup; don't park large payloads in Zustand.
- **Free-tier only:** do not introduce paid services or dependencies that break the free-tier deployment targets above.

## Commands

Once the monorepo is scaffolded, work is driven through pnpm + Turborepo from the repo root:

```bash
pnpm install            # install all workspaces
pnpm build              # turbo build across every app (Phase 1 verification gate)
pnpm dev                # run dev servers
docker compose up       # local PostgreSQL + Redis (a root docker-compose.yml is part of Phase 1)
```

Scope a command to one workspace with `pnpm --filter <app> <script>` (e.g. `pnpm --filter frontend dev`). Prisma lives in `packages/database` — run `pnpm --filter database prisma ...` for migrations/generate.

## Notes

- The user communicates in Vietnamese; planning docs mix English and Vietnamese. Replies in Vietnamese are welcome.
- `claude_handoff.md` asks Claude to pause for confirmation before running complex/destructive scaffolding commands.
