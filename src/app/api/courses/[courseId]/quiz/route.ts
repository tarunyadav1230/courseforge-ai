import { asc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { chapters, courses, quizzes } from "@/db/schema";
import { buildQuizPrompt } from "@/lib/ai/prompts";
import { generateStructuredJson } from "@/lib/ai/provider";
import { aiQuizSchema } from "@/lib/ai/schemas";
import { requireSession } from "@/lib/auth";
import { ApiError, handleApiError } from "@/lib/errors";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  assertValidUuid,
  generateQuizSchema,
  submitQuizScoreSchema,
} from "@/lib/validators";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ courseId: string }> },
) {
  try {
    const session = await requireSession();
    const { courseId } = await context.params;
    assertValidUuid(courseId, "course ID");

    const limit = checkRateLimit(`quiz:${session.userId}`, 8, 60_000);
    if (!limit.allowed) {
      throw new ApiError("Too many quiz requests. Try again shortly.", 429);
    }

    const body = await req.json().catch(() => ({}));
    const input = generateQuizSchema.parse(body);

    const db = getDb();
    const [course] = await db
      .select()
      .from(courses)
      .where(eq(courses.id, courseId))
      .limit(1);

    if (!course) {
      throw new ApiError("Course not found.", 404, "NOT_FOUND");
    }
    if (!course.isPublished && course.userId !== session.userId) {
      throw new ApiError("Forbidden.", 403, "FORBIDDEN");
    }

    const courseChapters = await db
      .select({ title: chapters.title })
      .from(chapters)
      .where(eq(chapters.courseId, courseId))
      .orderBy(asc(chapters.chapterIndex));

    const generated = await generateStructuredJson(aiQuizSchema, {
      userPrompt: buildQuizPrompt({
        courseTitle: course.title,
        difficulty: course.difficulty,
        chapterTitles: courseChapters.map((c) => c.title),
        questionCount: input.questionCount,
      }),
      temperature: 0.4,
      maxTokens: 2048,
    });

    await db.delete(quizzes).where(eq(quizzes.courseId, courseId));

    const [saved] = await db
      .insert(quizzes)
      .values({
        courseId,
        title: `${course.title} Quiz`,
        difficulty: course.difficulty,
        questionsJson: generated.questions,
      })
      .returning();

    return NextResponse.json({ quiz: saved }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ courseId: string }> },
) {
  try {
    const session = await requireSession();
    const { courseId } = await context.params;
    assertValidUuid(courseId, "course ID");
    const body = await req.json();
    const input = submitQuizScoreSchema.parse(body);

    const db = getDb();
    const [course] = await db
      .select({ userId: courses.userId, isPublished: courses.isPublished })
      .from(courses)
      .where(eq(courses.id, courseId))
      .limit(1);

    if (!course) {
      throw new ApiError("Course not found.", 404, "NOT_FOUND");
    }
    if (!course.isPublished && course.userId !== session.userId) {
      throw new ApiError("Forbidden.", 403, "FORBIDDEN");
    }

    const [existing] = await db
      .select()
      .from(quizzes)
      .where(eq(quizzes.courseId, courseId))
      .limit(1);

    if (!existing) {
      throw new ApiError("Quiz not found.", 404, "NOT_FOUND");
    }

    const nextBest =
      existing.bestScore === null
        ? input.score
        : Math.max(existing.bestScore, input.score);

    const [updated] = await db
      .update(quizzes)
      .set({
        bestScore: nextBest,
        attempts: existing.attempts + 1,
      })
      .where(eq(quizzes.id, existing.id))
      .returning();

    return NextResponse.json({ quiz: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
