# CourseForge AI — Architecture Guide

## High-Level Design

CourseForge AI is a full-stack Next.js 15 (App Router) application engineered with strict TypeScript, server-side AI orchestration, and relational PostgreSQL persistence via Drizzle ORM.

```mermaid
flowchart LR
  Browser["Next.js Client UI"] -->|HttpOnly Session Cookie| Middleware["Edge Middleware (Web Crypto)"]
  Middleware --> API["App Router API Routes"]
  API --> Auth["Auth (scrypt + HMAC-SHA256)"]
  API --> Zod["Zod Validation & Rate Limiter"]
  API --> AI["Server-Only AI Provider (Groq / Gemini)"]
  API --> YT["YouTube Data API v3 / Transcripts"]
  API --> DB["PostgreSQL (Neon + Drizzle ORM)"]
```

## Key Engineering Decisions

### 1. Server-Only AI & Third-Party Keys
Unlike client-heavy prototypes that expose `NEXT_PUBLIC_*` LLM keys in browser bundles, all calls to Groq, Gemini, and YouTube Data API execute exclusively inside authenticated API route handlers.

### 2. Multi-Provider AI Fallback + Strict Schema Validation
`src/lib/ai/provider.ts` implements an ordered fallback chain:
1. Groq primary model (`llama-3.3-70b-versatile`)
2. Groq fast fallback (`llama-3.1-8b-instant`)
3. Google Gemini fallback (`gemini-2.0-flash`)

Every structured LLM response passes through `extractJsonFromText()` (to strip markdown fences and handle preamble text) and strict Zod validation before touching PostgreSQL. If parsing fails, the provider retries once with corrective instructions.

### 3. Edge-Compatible Session Security
- Passwords are hashed using Node's `crypto.scryptSync` with random 16-byte salts and compared using `timingSafeEqual`.
- Session tokens are signed and verified using the Web Crypto API (`HMAC-SHA256`), allowing `src/middleware.ts` to enforce route protection on the Edge runtime while API routes verify session ownership on every resource mutation.

### 4. Normalized Relational Data Model
`src/db/schema.ts` defines six tables with proper foreign keys, cascading deletes, and indexes:
- `users`
- `courses`
- `chapters`
- `quizzes`
- `chapter_progress`
- `video_analyses`
