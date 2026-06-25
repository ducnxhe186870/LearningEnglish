# Implementation Plan: AI-Powered English Learning Platform (Phase 1 - Foundation)

This plan outlines the first phase of setting up the 100% Free-Tier Microservices Architecture, with a heavy focus on **performance, security, and maintainability** as requested.

## Goal
Establish the foundational structure using best practices for security (anti-DDoS), performance (optimized SQL, fast response), and stability (memory management). 

## User Review Required
> [!IMPORTANT]
> Please review the updated plan which now incorporates your requirements for high performance and security. If you approve, I will begin generating the actual folder structures and boilerplate code.

## Key Architectural Decisions (Based on your requirements)
> [!TIP]
> - **Dễ quản lý (Maintainability):** We will use **Turborepo + pnpm** workspaces. Đây là công cụ tiêu chuẩn hiện nay giúp quản lý cả Frontend và nhiều API Backend cực kỳ gọn gàng trong cùng một thư mục, build siêu nhanh nhờ cơ chế cache.
> - **Tránh DDoS & Bảo mật (Security):** 
>   - API Gateway sẽ được cấu hình sẵn **Rate Limiting** (`@nestjs/throttler`) để chặn spam request.
>   - Sử dụng **Helmet** để chặn các lỗ hổng bảo mật HTTP. 
>   - *Lưu ý: Khi public web, bạn nên trỏ tên miền qua Cloudflare (miễn phí) để được chống DDoS cấp độ mạng lưới.*
> - **SQL Tốt & Chống Lag (Database Perf):** 
>   - Sử dụng **Prisma ORM** (cú pháp dễ nhìn, an toàn) kết hợp với việc **đánh Index (Chỉ mục)** chuẩn ngay từ đầu cho các cột hay tìm kiếm. 
>   - Bật tính năng Connection Pooling (được hỗ trợ sẵn từ Aiven/Neon) để không bị sập DB khi có nghìn người truy cập cùng lúc.
> - **Web Mượt, Tránh Memory Leak (Stability):** 
>   - **Backend:** Các luồng Upload file nặng sẽ được dùng công nghệ **Streams** (đẩy data thẳng từ client qua server lên Cloudflare R2), tuyệt đối không lưu file vào RAM để tránh Memory Leak.
>   - **Frontend:** Dùng Next.js App Router (Server Components) giúp giảm thiểu tối đa code chạy dưới trình duyệt của máy khách (client), web sẽ tải nhanh hơn rất nhiều.

## Proposed Changes

### 1. Monorepo Setup (Turborepo + pnpm)
- Initialize the root project folder with Turborepo.
- Setup `pnpm-workspace.yaml` and shared configuration packages (`eslint-config`, `typescript-config`) for strict code quality.

### 2. Frontend Component (Performance Optimized)
- `apps/frontend/`: Initialize Next.js 15 (App Router).
- Install TailwindCSS and Shadcn UI.
- Setup Zustand (Global State) and React Query (with smart caching config to reduce backend load).

### 3. Backend API Gateway (Security Focused)
- `apps/api-gateway/`: Initialize NestJS API Gateway.
- Install and configure `@nestjs/throttler` (Rate Limiting) and `helmet`.
- Setup global Redis caching middleware to ensure fast response times for frequent database queries.

### 4. Backend Core Microservices
- `apps/auth-service/`: Initialize NestJS microservice for JWT authentication.
- `apps/upload-service/`: Initialize NestJS microservice ready for R2 streaming.

### 5. Local Development Environment
- `docker-compose.yml`: Create a local Docker Compose file for PostgreSQL and Redis to emulate the cloud environment locally.

## Verification Plan
### Automated Verification
- Run `pnpm build` across the entire workspace to ensure all apps compile correctly without memory issues.
### Manual Verification
- Start the local dev servers and verify the Gateway's Rate Limiter is functioning.
