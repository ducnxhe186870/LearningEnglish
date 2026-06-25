# Handoff Prompt for Claude CLI

**Hướng dẫn cho bạn:** Hãy copy toàn bộ nội dung bên dưới (từ chữ "Hello Claude...") và dán vào Claude CLI hoặc Claude Chat để Claude bắt đầu code chính xác theo ý tưởng chúng ta đã chốt nhé!

---

Hello Claude! Please act as an Expert Full-Stack Developer to initialize and build Phase 1 of an AI-Powered English Learning Platform. The system architecture, tech stack, and strict non-functional requirements have already been planned out and finalized. 

Please read the instructions carefully and start initializing the codebase.

## 1. Project Context & Requirements
- **Goal:** Build an English Learning Platform where users can upload images/PDFs/DOCX/PPTX, and AI automatically extracts vocabulary (with IPA, meaning, CEFR, parts of speech, examples) to generate flashcards and spaced repetition schedules.
- **Architecture Type:** Microservices with an API Gateway.
- **Monorepo Strategy:** Turborepo + pnpm workspaces.

## 2. Tech Stack (100% Free Tier Focus)
- **Frontend:** Next.js 15 (App Router), TypeScript, TailwindCSS, Shadcn UI, Zustand, React Query.
- **Backend (Microservices):** NestJS, TypeScript, REST API.
- **Database:** PostgreSQL (Aiven / Neon) via **Prisma ORM**.
- **Cache & Message Broker:** Redis (Upstash) for API caching and Pub/Sub event messaging.
- **Object Storage:** Cloudflare R2 (Using S3-compatible API).
- **AI Integration:** Google Gemini API (Vision + Text).

## 3. Strict Non-Functional Requirements (CRITICAL)
- **Maintainability:** Configure strict ESLint and TypeScript rules across the Turborepo workspace.
- **Anti-DDoS & Security:** Implement Rate Limiting (`@nestjs/throttler`) and security headers (`helmet`) immediately in the API Gateway.
- **SQL Optimization:** Write an optimized Prisma Schema with strict Indexing on frequently queried fields (e.g., `word`, `user_id`). Prepare the app for Connection Pooling (PgBouncer).
- **Smooth Frontend:** Maximize the use of Next.js Server Components (RSC) to reduce client bundle size. Implement React Query with smart caching.
- **Prevent Memory Leaks:** 
  - **Backend:** You MUST implement **Streams** for all file uploads (from Frontend -> Gateway -> Upload Service -> Cloudflare R2). Never load large files entirely into RAM.
  - **Frontend:** Ensure strict React `useEffect` cleanups and avoid storing large payloads in global state unnecessarily.

## 4. Phase 1 Tasks For You To Execute
Please execute the following steps logically, stopping to ask for my confirmation if you need to run complex commands:
1. Initialize a new Turborepo monorepo with `pnpm` workspace configurations.
2. Initialize `apps/frontend` (Next.js 15), configure Tailwind CSS, and set up Shadcn UI.
3. Initialize `apps/api-gateway` (NestJS) and configure Throttler, Helmet, and Redis caching.
4. Initialize `apps/auth-service` (NestJS microservice) for JWT authentication.
5. Initialize `apps/upload-service` (NestJS microservice) and set up the S3/R2 upload streaming logic.
6. Setup a shared `packages/database` workspace with Prisma ORM containing the initial schema (Users, Topics, Uploaded Files, Vocabularies, Flashcards).
7. Create a `docker-compose.yml` at the root to spin up local PostgreSQL and Redis for local development.

## 5. Reference Files
There is a file named `system_architecture.md` located in this directory. Please read it using your file reading tools to understand the exact Mermaid diagrams, Microservices flows, and ERD Database schema before you start coding.
