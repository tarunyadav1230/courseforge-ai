import { z } from "zod";
import { ApiError } from "./errors";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function assertValidUuid(value: string, label = "ID"): void {
  if (!isValidUuid(value)) {
    throw new ApiError(`Invalid ${label}.`, 400, "INVALID_ID");
  }
}

export const CATEGORIES = [
  "Programming",
  "AI & Data Science",
  "Web Development",
  "Cloud & DevOps",
  "Design & UX",
  "Business & Career",
] as const;

export const DIFFICULTIES = ["beginner", "intermediate", "advanced"] as const;

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(120, "Name is too long."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const generateOutlineSchema = z.object({
  topic: z
    .string()
    .trim()
    .min(3, "Topic must be at least 3 characters.")
    .max(180, "Topic is too long."),
  category: z.enum(CATEGORIES),
  difficulty: z.enum(DIFFICULTIES),
  chapterCount: z.number().int().min(3).max(10).default(5),
  duration: z.string().trim().min(2).max(50).default("2 hours"),
  includeVideo: z.boolean().default(true),
  description: z.string().trim().max(600).optional(),
});

export const updateCourseSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  description: z.string().trim().min(10).max(1200).optional(),
  isPublished: z.boolean().optional(),
  outlineJson: z
    .object({
      title: z.string().min(1),
      description: z.string().min(1),
      category: z.string().min(1),
      difficulty: z.enum(DIFFICULTIES),
      estimatedDuration: z.string().min(1),
      prerequisites: z.array(z.string()),
      chapters: z
        .array(
          z.object({
            index: z.number().int().min(0),
            title: z.string().min(1).max(200),
            summary: z.string().min(1).max(800),
            durationMinutes: z.number().int().min(5).max(180),
            learningObjectives: z.array(z.string()).min(1).max(8),
          }),
        )
        .min(1)
        .max(12),
    })
    .optional(),
});

export const generateQuizSchema = z.object({
  questionCount: z.number().int().min(3).max(10).default(5),
});

export const submitQuizScoreSchema = z.object({
  score: z.number().int().min(0).max(100),
});

export const videoAnalysisSchema = z.object({
  youtubeUrl: z
    .string()
    .trim()
    .url("Enter a valid YouTube URL.")
    .refine(
      (url) =>
        /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)/i.test(
          url,
        ),
      "URL must be a valid YouTube video link.",
    ),
});
