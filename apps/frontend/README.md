# @duancanhan/frontend — LinguistAI Web App

Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + React Query + Zustand.
The UI implements the LinguistAI mobile design: a dark, glassmorphic English-
learning app driven by AI vocabulary extraction and SM-2 spaced repetition.

## Screens

| Route             | Screen                          |
| ----------------- | ------------------------------- |
| `/login`          | Login & sign up                 |
| `/`               | Dashboard (Learn) — stats, review, recent topics |
| `/vocab`          | Vocabulary library (topic list) |
| `/vocab/[topicId]`| Topic detail with word cards    |
| `/study`          | Study mode — 3D flip flashcards (focus, no nav) |
| `/quiz`           | Quiz mode — fill-in-the-blank (focus, no nav)   |
| `/upload`         | Upload document (drag & drop)   |
| `/profile`        | Profile & settings + activity   |

## Architecture notes

- **Server state** flows through React Query hooks in `src/lib/api.ts`. They
  currently resolve mock data (`src/lib/mock-data.ts`); going live means
  swapping each `queryFn` for a `fetch(\`${API_BASE}/…\`)` to the API Gateway
  (`NEXT_PUBLIC_API_URL`). Cache keys and component code stay unchanged.
- **Client state** is minimal and lives in Zustand (`src/store/auth-store.ts`)
  — only the session identity, per the "no large payloads in Zustand" rule.
- **Domain types** (`VocabularyItem`, `CefrLevel`, `PartOfSpeech`, …) come from
  the shared `@duancanhan/types` workspace package, so the UI never drifts from
  what the AI / Learning services produce.
- **Design tokens** live in `src/app/globals.css` (`@theme` block): indigo→violet
  primary, mint-green success, glass surfaces, CEFR colour bands.

## Local development

```bash
pnpm install          # from the repo root
pnpm --filter @duancanhan/frontend dev
```

### ⚠️ Running on a Windows drive under WSL (`/mnt/d`, 9p mount)

This repo lives on `/mnt/d`. WSL's 9p mount owns files as `uid=0` and rejects
`chmod`, `utimes`, and the reflink path of `fs.copyFile` with `EPERM` — which
breaks `pnpm install` and `next build`. Two options:

**Recommended:** clone/move the repo onto the WSL native filesystem (e.g.
`~/duancanhan`) — everything then works with no workarounds.

**If you must stay on `/mnt/d`:** export the bundled compatibility shim (it only
swallows `EPERM`, so it's a no-op on native filesystems and on Vercel) before
running pnpm:

```bash
export NODE_OPTIONS="--require $PWD/apps/frontend/scripts/fs-compat.cjs"

# install with the package store + virtual store on the Linux filesystem
pnpm install \
  --config.store-dir="$HOME/.pnpm-store" \
  --config.virtual-store-dir="$HOME/lingua-vstore"

pnpm --filter @duancanhan/frontend dev    # or build
```

`package-import-method=copy` is already set in the root `.npmrc` for the same
reason (hard-linking from the store fails on 9p).
