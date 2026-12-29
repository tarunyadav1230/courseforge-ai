import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileDown,
  ShieldCheck,
  Sparkles,
  Video,
  Zap,
} from "lucide-react";
import { Logo } from "@/components/layout/logo";

const FEATURES = [
  {
    icon: Sparkles,
    title: "Structured Syllabus Generation",
    description:
      "Turn any topic into a sequenced multi-chapter outline with clear learning objectives, prerequisites, and estimated pacing.",
  },
  {
    icon: BookOpen,
    title: "In-Depth Chapter Lessons",
    description:
      "Generate comprehensive explanations, key takeaways, code examples, and hands-on practice prompts validated with Zod schemas.",
  },
  {
    icon: Video,
    title: "YouTube Video Studio",
    description:
      "Paste any YouTube lecture URL to extract its transcript and synthesize executive summaries, markdown study notes, and quizzes.",
  },
  {
    icon: CheckCircle2,
    title: "Interactive Quizzes & Progress",
    description:
      "Test retention with AI-generated multiple-choice quizzes, instant explanations, best-score tracking, and chapter completion.",
  },
  {
    icon: FileDown,
    title: "One-Click PDF Study Guides",
    description:
      "Export your full course syllabus, chapter notes, and code snippets as a clean, printable A4 study guide directly from the browser.",
  },
  {
    icon: ShieldCheck,
    title: "Server-Side Security First",
    description:
      "Zero client-exposed API keys, scrypt password hashing, HMAC-signed HttpOnly session cookies, rate limiting, and ownership checks.",
  },
];

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Define your goal",
    detail: "Choose a topic, category, difficulty level, duration, and chapter count.",
  },
  {
    step: "02",
    title: "Review & edit syllabus",
    detail: "Inspect the AI-generated outline, customize objectives, or regenerate.",
  },
  {
    step: "03",
    title: "Generate & learn",
    detail: "Produce lessons, pair curated videos, track progress, take quizzes, and export PDFs.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="hover:text-slate-900">
              Features
            </a>
            <a href="#workflow" className="hover:text-slate-900">
              How it works
            </a>
            <Link href="/explore" className="hover:text-slate-900">
              Explore
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
            >
              Get started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.28),_transparent_60%)]" />
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-200">
              <Zap className="h-3.5 w-3.5" />
              Powered by Groq & Gemini with strict schema validation
            </div>
            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
              Build structured courses{" "}
              <span className="bg-gradient-to-r from-indigo-300 via-sky-300 to-emerald-300 bg-clip-text text-transparent">
                from any topic
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              CourseForge AI turns your learning goals into organized syllabi,
              deep chapter lessons, curated YouTube tutorials, interactive
              quizzes, and downloadable PDF study guides.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-400 sm:w-auto"
              >
                Create your first course
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/explore"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 sm:w-auto"
              >
                Explore published courses
              </Link>
            </div>
          </div>

          {/* Workflow Strip */}
          <div
            id="workflow"
            className="mx-auto mt-16 grid max-w-4xl gap-4 sm:grid-cols-3"
          >
            {PIPELINE_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 backdrop-blur"
              >
                <span className="font-mono text-xs font-semibold text-indigo-400">
                  STEP {item.step}
                </span>
                <h2 className="mt-2 text-base font-semibold text-white">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            Engineered for real learning workflows
          </h2>
          <p className="mt-3 text-slate-600">
            Every layer—from prompt design and Zod validation to authentication
            and progress tracking—is built for clarity and reliability.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-500 sm:flex-row sm:px-6">
          <Logo />
          <p>
            Built with Next.js 15, TypeScript, Drizzle ORM, and PostgreSQL. MIT
            Licensed.
          </p>
        </div>
      </footer>
    </div>
  );
}
