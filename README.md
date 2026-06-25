# duancanhan — AI-Powered English Learning Platform

Microservices monorepo (Turborepo + pnpm). Upload images / PDF / DOCX / PPTX → Gemini extracts vocabulary → flashcards + spaced repetition.

See `DETAILED_IMPLEMENTATION_PLAN.md` for the full roadmap, `system_architecture.md` for diagrams + ERD, and `CLAUDE.md` for agent guidance.

## Requirements

- Node.js **24** (`.nvmrc`)
- pnpm **10** (pinned via `packageManager`; corepack/pnpm auto-switches)

## Setup

```bash
pnpm install          # install all workspaces
cp .env.example .env   # then fill in secrets
docker compose up -d   # local PostgreSQL + Redis (added in Phase 2)
```

## Common commands

```bash
pnpm build            # turbo build across all packages
pnpm lint             # lint all packages
pnpm test             # run tests
pnpm dev              # run dev servers
pnpm format           # prettier write

# scope to one workspace
pnpm --filter @duancanhan/<name> <script>
```

## Layout

- `apps/*` — frontend + NestJS services (api-gateway, auth, upload, ai, learning; quiz/sr/notification reserved).
- `packages/*` — shared `database` (Prisma), `contracts` (events), `types` (DTOs), `typescript-config`, `eslint-config`.
