import { z } from "zod";
import { stripOuterQuotes } from "./utils";

const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z.string().optional(),
  AUTH_SECRET: z.string().optional(),
  GROQ_API_KEY: z.string().optional(),
  GROQ_PRIMARY_MODEL: z.string().default("llama-3.3-70b-versatile"),
  GROQ_FALLBACK_MODEL: z.string().default("llama-3.1-8b-instant"),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-2.0-flash"),
  YOUTUBE_API_KEY: z.string().optional(),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
});

export function getServerEnv() {
  const parsed = serverEnvSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: stripOuterQuotes(process.env.DATABASE_URL),
    AUTH_SECRET: stripOuterQuotes(process.env.AUTH_SECRET),
    GROQ_API_KEY: stripOuterQuotes(process.env.GROQ_API_KEY),
    GROQ_PRIMARY_MODEL: stripOuterQuotes(process.env.GROQ_PRIMARY_MODEL),
    GROQ_FALLBACK_MODEL: stripOuterQuotes(process.env.GROQ_FALLBACK_MODEL),
    GEMINI_API_KEY: stripOuterQuotes(process.env.GEMINI_API_KEY),
    GEMINI_MODEL: stripOuterQuotes(process.env.GEMINI_MODEL),
    YOUTUBE_API_KEY: stripOuterQuotes(process.env.YOUTUBE_API_KEY),
    NEXT_PUBLIC_APP_URL:
      stripOuterQuotes(process.env.NEXT_PUBLIC_APP_URL) ||
      "http://localhost:3000",
  });

  if (!parsed.success) {
    throw new Error(
      `Invalid environment configuration: ${parsed.error.message}`,
    );
  }

  return parsed.data;
}
