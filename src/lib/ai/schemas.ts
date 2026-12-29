import { z } from "zod";

export const aiCourseOutlineSchema = z.object({
  title: z.string().min(3).max(180),
  description: z.string().min(10).max(1200),
  category: z.string().min(2).max(80),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  estimatedDuration: z.string().min(2).max(60),
  prerequisites: z.array(z.string().min(1)).max(8).default([]),
  chapters: z
    .array(
      z.object({
        index: z.number().int().min(0),
        title: z.string().min(2).max(200),
        summary: z.string().min(5).max(800),
        durationMinutes: z.number().int().min(5).max(180),
        learningObjectives: z.array(z.string().min(2)).min(1).max(6),
      }),
    )
    .min(1)
    .max(12),
});

export const aiChapterContentSchema = z.object({
  overview: z.string().min(10),
  sections: z
    .array(
      z.object({
        heading: z.string().min(2),
        explanation: z.string().min(10),
        keyPoints: z.array(z.string().min(2)).min(1).max(8),
        codeExample: z.string().optional(),
        codeLanguage: z.string().optional(),
      }),
    )
    .min(1)
    .max(8),
  practicePrompt: z.string().min(5),
  takeaways: z.array(z.string().min(2)).min(1).max(8),
});

export const aiQuizQuestionSchema = z.object({
  question: z.string().min(5),
  options: z.tuple([z.string(), z.string(), z.string(), z.string()]),
  correctAnswer: z.string().min(1),
  explanation: z.string().min(5),
});

export const aiQuizSchema = z.object({
  questions: z.array(aiQuizQuestionSchema).min(1).max(15),
});

export const aiVideoAnalysisSchema = z.object({
  summary: z.string().min(10),
  keyConcepts: z.array(z.string().min(2)).min(1).max(12),
  studyNotesMarkdown: z.string().min(10),
  quizQuestions: z.array(aiQuizQuestionSchema).min(1).max(6),
});
