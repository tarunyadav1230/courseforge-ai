# CourseForge AI

An independently engineered, full-stack **AI Course Generator** built with **Next.js 15 (App Router)**, **TypeScript (strict mode)**, **Tailwind CSS v4**, **Drizzle ORM**, **PostgreSQL (Neon)**, and **Groq / Google Gemini**.

Turn any topic into a structured syllabus with learning objectives, deep chapter lessons, curated YouTube tutorials, interactive quizzes, progress tracking, and downloadable PDF study guides.

---

## Features

- **Multi-Step Course Wizard**: Define category, topic, goals, difficulty, chapter count, duration, and video preference to generate a structured syllabus.
- **Full Chapter Lesson Generation**: Generate detailed explanations, key takeaways, code examples, and hands-on practice prompts with automatic YouTube tutorial matching.
- **Interactive Course Player**: Track chapter completion, watch embedded tutorials, take AI-generated multiple-choice quizzes with instant explanations & best-score persistence, and export clean A4 PDF study guides.
- **Video Studio**: Paste a captioned YouTube lecture URL to extract its transcript and synthesize an executive summary, key concepts, markdown study notes, and quiz questions.
- **Explore Catalog**: Publish finished courses and browse/filter community courses by category and search query.
- **Security-First Backend**:
  - Zero client-exposed AI/YouTube API keys (`server-only` execution)
  - Salted `scrypt` password hashing with `timingSafeEqual` verification
  - HMAC-SHA256 signed `HttpOnly` session cookies (Web Crypto API, Edge-compatible)
  - Zod validation on every request payload and every AI JSON response
  - Per-user/IP rate limiting on auth and AI generation endpoints
  - Ownership checks on every course read/update/delete/generate operation
  - Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`)

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router) + React 19 + TypeScript (strict) |
| Styling | Tailwind CSS v4 + Lucide Icons |
| Database | PostgreSQL (Neon Serverless) + Drizzle ORM |
| Auth | Built-in salted `scrypt` + HMAC-SHA256 HttpOnly sessions |
| AI Providers | Groq SDK (`llama-3.3-70b-versatile` / `llama-3.1-8b-instant`) + Google Gemini fallback |
| Media & Export | YouTube Data API v3, `youtube-transcript`, `jsPDF` |
| Validation | Zod |
| Testing & CI | Vitest, ESLint, GitHub Actions |

---

## Project Structure

```text
courseforge-ai/
├── .github/workflows/ci.yml      # Typecheck, lint, test, and build CI
├── docs/ARCHITECTURE.md          # Architecture diagram & engineering decisions
├── src/
│   ├── app/
│   │   ├── (marketing)/          # Public landing page
│   │   ├── (auth)/               # Login & registration pages
│   │   ├── (app)/                # Authenticated dashboard, wizard, explore, video studio, course player
│   │   └── api/                  # REST API routes (auth, courses, chapters, quiz, video-studio, health)
│   ├── components/
│   │   ├── ui/                   # Accessible primitive components
│   │   ├── layout/               # AppShell (responsive sidebar + mobile bottom nav) & Logo
│   │   └── course/               # CourseCard component
│   ├── db/
│   │   ├── index.ts              # Lazy Neon/Drizzle singleton
│   │   └── schema.ts             # Normalized PostgreSQL schema
│   ├── lib/
│   │   ├── ai/                   # Prompts, Zod schemas, JSON extractor, Groq/Gemini provider
│   │   ├── auth.ts               # scrypt password hashing & cookie helpers
│   │   ├── session-token.ts      # Edge-compatible Web Crypto HMAC-SHA256 token signer/verifier
│   │   ├── errors.ts             # Typed ApiError & centralized response handler
│   │   ├── rate-limit.ts         # Sliding-window rate limiter
│   │   ├── validators.ts         # Request & domain Zod schemas
│   │   ├── youtube.ts            # Server-only YouTube search & URL ID parser
│   │   └── pdf-export.ts         # Client-side A4 PDF study guide generator
│   └── middleware.ts             # Edge route protection
└── tests/                        # Vitest unit tests
```

---

## Getting Started

### 1. Clone and install dependencies

```bash
git clone <your-repo-url>
cd courseforge-ai
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string (e.g., from [Neon](https://neon.tech)) |
| `AUTH_SECRET` | Yes | Random 32+ char string used to sign session cookies |
| `GROQ_API_KEY` | Yes* | Groq API key for fast LLM generation |
| `GEMINI_API_KEY` | Optional* | Google Gemini API key (used as automatic fallback) |
| `YOUTUBE_API_KEY` | Optional | YouTube Data API v3 key for chapter video matching |
| `NEXT_PUBLIC_APP_URL` | Optional | Public URL of your deployment |

\*At least one of `GROQ_API_KEY` or `GEMINI_API_KEY` is required for AI generation.

### 3. Push the database schema

```bash
npm run db:push
```

### 4. Run locally

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle |
| `npm run start` | Run production server |
| `npm run typecheck` | Run TypeScript compiler check (`tsc --noEmit`) |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest unit tests |
| `npm run db:generate` | Generate Drizzle SQL migration files |
| `npm run db:push` | Push schema directly to PostgreSQL |
| `npm run db:studio` | Open Drizzle Studio database inspector |

---

## Deployment (Vercel)

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Set all environment variables from `.env.example` in Project Settings → Environment Variables.
4. Ensure your PostgreSQL schema is pushed (`npm run db:push`).
5. Deploy! The health check endpoint is available at `/api/health`.

---

## Reference & Attribution

This project is an **independent implementation** written from scratch in TypeScript with an original folder structure, UI design, authentication system, database schema, server-side AI orchestration, and automated tests. The high-level concept of an AI-assisted course generator was inspired by [RAJEEVTIWARI8052/app-coursegeneratro](https://github.com/RAJEEVTIWARI8052/app-coursegeneratro) (no license file was present in the reference repository, so no source code was copied).

## License

This project is licensed under the [MIT License](LICENSE).
