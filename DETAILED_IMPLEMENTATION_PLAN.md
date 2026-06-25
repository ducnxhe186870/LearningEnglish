# Detailed Implementation Plan — AI English Learning Platform

> Derived from `system_architecture.md`, `implementation_plan.md`, and `claude_handoff.md`.
> Microservices + API Gateway, Turborepo/pnpm monorepo, 100% free-tier. **No code is written yet** — this is the build roadmap.

## Settled Decisions (MVP-first)

| # | Decision | Choice |
|---|----------|--------|
| 1 | Runtime / package manager | **Node.js 24 LTS**, **pnpm 10** (both pinned via `engines` + `packageManager`) |
| 2 | Package namespace | **`@duancanhan/*`** |
| 3 | Document extraction libs | PDF → **`pdf-parse`**, DOCX → **`mammoth`**, PPTX → **`officeparser`** (simplest stable for MVP). Extraction runs in the **Upload / document-processing service**, never the API Gateway. |
| 4 | AI model + guardrails | **Gemini 2.5 Flash**. Guardrails: cache processed documents (skip re-analysis), dedupe to avoid duplicate AI calls, enforce file-size limits before upload reaches AI. |
| 5 | Shared packages | Build **`packages/contracts`** (event schemas) and **`packages/types`** (DTOs) **from day one**. |
| 6 | First milestone | A **working vertical slice through Phase 7** (upload → AI → vocab/flashcards queryable), **not** scaffold-only. |

### MVP scope vs. deferred

- **In MVP (Milestone 1):** Phases 0–7 — monorepo, DB, local infra, Gateway, Auth, Upload (streaming + extraction), AI (Gemini 2.5 Flash), Learning. Demo surface = REST API (Swagger) plus a thin upload/view frontend slice.
- **Deferred (post-MVP):** Phase 8 (Quiz + Spaced Repetition), Phase 9 (Notifications), full Phase 10 frontend, Phase 11 hardening/deploy. Build only after the core pipeline works end-to-end.

## Guiding principles (apply to every phase)

- **Streaming uploads only** — Client → Gateway → Upload Service → R2 via Node streams. Never buffer a whole file in RAM.
- **Security at the Gateway from commit #1** — `@nestjs/throttler` + `helmet`, the only externally-exposed service.
- **Event-first inter-service comms** — Redis Pub/Sub for heavy/async work, not synchronous service chains.
- **Indexed Prisma schema** — `@@index` on hot columns (`word`, `user_id`, `next_review_date`) from the first migration.
- **RSC-first frontend** — minimize client bundle; strict `useEffect` cleanup; no large payloads in Zustand.
- **Verification gate** — each phase ends green on `pnpm build` + `pnpm lint` before moving on.

---

## Phase 0 — Monorepo Foundation

**Goal:** A buildable empty skeleton with shared tooling.

Tasks:
1. `git init` + root `.gitignore` (node_modules, .env, .turbo, dist, .next, generated Prisma client).
2. Init Turborepo: root `package.json` with `"packageManager": "pnpm@10.x"`, `"engines": { "node": ">=24", "pnpm": ">=10" }`, `.nvmrc` = `24`; `pnpm-workspace.yaml` (`apps/*`, `packages/*`), `turbo.json` (pipelines: `build`, `dev`, `lint`, `test`, with correct `dependsOn` and `outputs`).
3. Shared config packages:
   - `packages/typescript-config` — base/nestjs/nextjs tsconfig presets, `strict: true`.
   - `packages/eslint-config` — shared strict ESLint flat config.
4. Root scripts: `build`, `dev`, `lint`, `format` delegating to turbo.
5. Create **`packages/contracts`** (event payload schemas — see catalog below) and **`packages/types`** (shared DTOs/enums) now, even if near-empty, so services import them from the first commit.

**Verify:** `pnpm install && pnpm build` succeeds on an empty workspace; `node -v` → 24.x, `pnpm -v` → 10.x.

All packages publish under the **`@duancanhan/*`** namespace (e.g. `@duancanhan/database`, `@duancanhan/contracts`, `@duancanhan/types`, `@duancanhan/typescript-config`, `@duancanhan/eslint-config`).

---

## Phase 1 — Shared Database Package (`packages/database`)

**Goal:** Single Prisma source of truth, consumed by every backend service.

Tasks:
1. Init Prisma; `schema.prisma` modeling the ERD exactly: `users, topics, uploaded_files, analysis_results, vocabularies, flashcards, learning_progress, quizzes, quiz_questions, quiz_answers, notifications`.
2. Indexes/constraints: `@@index` on `vocabularies.word`, all `user_id` FKs, `learning_progress.next_review_date`; unique on `users.email`; `jsonb` for `raw_gemini_response` and `quiz_questions.options`.
3. Export a typed Prisma client wrapper (singleton, pool-friendly) + re-export generated types for service DTOs.
4. `directUrl` vs pooled `url` env split (PgBouncer/Neon-pooler aware). Migrations use direct; runtime uses pooled.
5. Seed script (optional dev data).

**Verify:** `prisma validate`, `prisma generate`, and a migration applies against local Docker Postgres.

> Note: ERD is one logical schema now. Physical per-service DB isolation is a later concern — keep models grouped so they can be split.

---

## Phase 2 — Local Dev Environment

**Goal:** Reproducible local infra.

Tasks:
1. Root `docker-compose.yml`: PostgreSQL + Redis (pinned versions, named volumes, healthchecks).
2. `.env.example` documenting every var (DB url/directUrl, REDIS_URL, R2 keys/bucket/endpoint, GEMINI_API_KEY, JWT secrets).
3. Document `docker compose up` → `pnpm --filter database prisma migrate dev` bootstrap order.

**Verify:** Services come up healthy; Prisma migrates against the container.

---

## Phase 3 — API Gateway (`apps/api-gateway`)

**Goal:** The secure front door. Built before downstream services so they can be wired incrementally.

Tasks:
1. Init NestJS. Global `helmet`, CORS allow-list, `@nestjs/throttler` (per-IP limits), global validation pipe (`class-validator`, whitelist + transform).
2. Redis cache module (global) for hot GETs; cache-key + TTL strategy.
3. Routing layer to downstream services (HTTP proxy or Nest client). Centralized JWT guard that validates tokens before forwarding.
4. Standardized error filter + request-id logging.
5. Health endpoint.

**Verify:** Boots, rate limiter returns 429 past threshold, helmet headers present, unauthenticated protected route → 401.

---

## Phase 4 — Auth Service (`apps/auth-service`)

**Goal:** Identity + JWT issuance.

Tasks:
1. NestJS service. Endpoints: register, login, refresh, me. Bcrypt/argon2 password hashing.
2. JWT access + refresh strategy; refresh rotation. Shared JWT secret/public key with Gateway guard.
3. Uses `packages/database` for `users`. Validation DTOs.
4. (Optional, later) OAuth providers.

**Verify:** Full register→login→access-protected-route→refresh cycle through the Gateway.

---

## Phase 5 — Upload Service (`apps/upload-service`) ⚠️ streaming-critical

**Goal:** Stream files to R2, persist metadata, emit events.

Tasks:
1. NestJS service. S3-compatible R2 client (`@aws-sdk/client-s3` + `lib-storage` multipart upload).
2. **Streaming pipeline**: receive multipart stream at Gateway → pipe through to Upload Service → pipe to R2 `Upload`. No `Buffer` of full file, no temp full-file writes. Backpressure respected.
3. File-type validation (image / pdf / docx / pptx), **enforced size limits** (cost guardrail — reject oversized files before they reach storage/AI), extension sanity checks on the stream header.
4. Persist `uploaded_files` row. **Document-processing module** (runs here in the service, **never in the Gateway**) extracts text per type:
   - PDF → **`pdf-parse`**
   - DOCX → **`mammoth`**
   - PPTX → **`officeparser`**
   Images skip extraction and go straight to publish.
5. Publish Redis events: `FileUploaded` (images) / `TextExtracted` (docs) with file id + R2 key + user/topic context + a **content hash** (for the AI dedupe/cache guardrail). Payload contracts live in `@duancanhan/contracts`.

**Verify:** Large-file upload completes with flat memory profile (watch RSS); oversized file rejected; R2 object exists; event observed on the broker with content hash.

> MVP note: extraction lives as a module inside the Upload service (the "document-processing service"), not a separate deployable — splitting it out is a post-MVP option.

---

## Phase 6 — AI Service (`apps/ai-service`)

**Goal:** Turn uploaded content into structured vocabulary via Gemini.

Tasks:
1. NestJS worker subscribing to `FileUploaded` / `TextExtracted`.
2. **Gemini 2.5 Flash** integration: Vision for images (fetch from R2 by key), Text for extracted document text. Prompt returns strict JSON: `word, ipa, stress, part_of_speech, vietnamese_meaning, example_sentence, cefr_level`.
3. **Cost guardrails (required):**
   - **Cache by content hash** — if a document's hash already has an `analysis_results` row with `status = done`, reuse it instead of calling Gemini.
   - **Dedupe** — skip words already extracted for the same file/topic; avoid duplicate AI calls on re-uploads.
   - Respect upstream **file-size limits** (Phase 5) so no oversized payload reaches the API.
4. Robustness: schema-validate Gemini output, retry/backoff, rate-limit handling. Store `analysis_results` (raw response + status).
5. Hand structured vocab to Learning Service (event `VocabExtracted`).

**Verify:** Dropping a test event yields validated vocab persisted via Learning Service; re-processing the same content hits the cache (no second Gemini call); malformed output is caught, not crashed.

---

## Phase 7 — Learning Service (`apps/learning-service`)

**Goal:** Own vocab, topics, flashcards.

Tasks:
1. CRUD for `topics`, `vocabularies`, `flashcards`. Consume `VocabExtracted` to persist + auto-generate flashcards.
2. Read APIs (paginated, cached at Gateway) for vocab lists by topic/user.
3. Emit `VocabReady` for notifications.

**Verify:** End-to-end: upload → AI → vocab + flashcards queryable through Gateway.

---

## Phase 8 — Spaced Repetition + Quiz Services

**Goal:** Learning loop.

Tasks:
1. **SR Service** (`apps/sr-service`): SM-2 algorithm over `learning_progress` (`repetition_level`, `ease_factor`, `interval_days`, `next_review_date`). Endpoint: cards due today; record review result → recompute schedule (Day 1→3→7→15→30 progression). Index-driven "due" query.
2. **Quiz Service** (`apps/quiz-service`): generate quizzes from vocab (`quiz_questions` types: multiple-choice, fill-in, etc.), score submissions (`quizzes`, `quiz_answers`), feed results back into SR.

**Verify:** Reviewing a card reschedules it correctly; quiz submission scores and updates progress.

---

## Phase 9 — Notification Service (`apps/notification-service`)

**Goal:** Async user nudges.

Tasks:
1. Subscribe to broker triggers (`VocabReady`, due-review reminders). Persist `notifications`.
2. Delivery channels (email / push) — start with in-app persisted notifications, real-time via WebSocket/SSE through Gateway.

**Verify:** Triggering an event creates a notification row and pushes to a connected client.

---

## Phase 10 — Frontend (`apps/frontend`)

**Goal:** Next.js 15 UI, RSC-first.

Tasks:
1. Init Next.js 15 App Router + Tailwind + Shadcn UI. Zustand for minimal client state; React Query with conservative cache config.
2. Auth flow (login/register, token storage, refresh).
3. Upload UI with **streaming** multipart upload + progress; never hold full file in JS memory.
4. Pages: dashboard, topics, vocab/flashcard study, quiz, review queue, notifications.
5. WebSocket/SSE client for live analysis-complete updates. Strict `useEffect` cleanups.

**Verify:** Full user journey against running backend; Lighthouse/bundle check confirms small client JS.

---

## Phase 11 — Hardening & Deployment

Tasks:
1. Cross-cutting: structured logging + request-id propagation across services; consistent error envelope; graceful shutdown (drain Redis subscribers, close Prisma).
2. Connection pooling verified (Neon/Aiven pooler or PgBouncer).
3. CI: turbo `build`/`lint`/`test` on PR; Prisma migrate check.
4. Deploy: Frontend → Vercel; services → Railway/Render; managed Postgres/Redis/R2; Cloudflare DNS proxy for network DDoS protection.
5. Env/secret management per environment.

---

## Cross-cutting deliverables to define early

- **`@duancanhan/contracts`** (built day one) — event payload schemas + producer/consumer map for: `FileUploaded`, `TextExtracted`, `VocabExtracted`, `VocabReady`, review-reminder. Each carries the **content hash** used for AI caching/dedupe.
- **`@duancanhan/types`** (built day one) — shared DTOs/enums (CEFR levels, part-of-speech, file types) so services and frontend don't drift.
- **Error & response envelope** — one shape across the Gateway.

## Build order (MVP-first)

**Milestone 1 — vertical slice:** `0 → 1 → 2 → 3 → 4 → 5 → 6 → 7`
Auth (4) and the Gateway (3) unblock everything; **Upload (5) → AI (6) → Learning (7)** is the core value pipeline and the end-to-end demo target. Demo surface = Swagger/REST plus a thin upload-and-view frontend slice.

**Post-MVP:** `8 (Quiz + SR) → 9 (Notifications) → 10 (full Frontend) → 11 (hardening + deploy)` — only after the slice works.
