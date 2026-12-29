import { and, asc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { chapterProgress, chapters, courses, quizzes } from "@/db/schema";
import { getSession, requireSession } from "@/lib/auth";
import { ApiError, handleApiError } from "@/lib/errors";
import { updateCourseSchema } from "@/lib/validators";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertValidCourseId(courseId: string) {
  if (!UUID_REGEX.test(courseId)) {
    throw new ApiError("Invalid course ID.", 400, "INVALID_ID");
  }
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ courseId: string }> },
) {
  try {
    const { courseId } = await context.params;
    assertValidCourseId(courseId);

    const session = await getSession();
    const db = getDb();

    const [course] = await db
      .select()
      .from(courses)
      .where(eq(courses.id, courseId))
      .limit(1);

    if (!course) {
      throw new ApiError("Course not found.", 404, "NOT_FOUND");
    }

    const isOwner = Boolean(session && course.userId === session.userId);
    if (!course.isPublished && !isOwner) {
      throw new ApiError(
        "You do not have permission to view this course.",
        403,
        "FORBIDDEN",
      );
    }

    const courseChapters = await db
      .select()
      .from(chapters)
      .where(eq(chapters.courseId, courseId))
      .orderBy(asc(chapters.chapterIndex));

    const [courseQuiz] = await db
      .select()
      .from(quizzes)
      .where(eq(quizzes.courseId, courseId))
      .limit(1);

    const completedChapterIds = session
      ? (
          await db
            .select({ chapterId: chapterProgress.chapterId })
            .from(chapterProgress)
            .where(
              and(
                eq(chapterProgress.userId, session.userId),
                eq(chapterProgress.courseId, courseId),
              ),
            )
        ).map((r) => r.chapterId)
      : [];

    return NextResponse.json({
      course,
      chapters: courseChapters,
      quiz: courseQuiz ?? null,
      completedChapterIds,
      isOwner,
    });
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
    assertValidCourseId(courseId);

    const body = await req.json();
    const input = updateCourseSchema.parse(body);

    const db = getDb();
    const [existing] = await db
      .select({ id: courses.id, userId: courses.userId })
      .from(courses)
      .where(eq(courses.id, courseId))
      .limit(1);

    if (!existing) {
      throw new ApiError("Course not found.", 404, "NOT_FOUND");
    }
    if (existing.userId !== session.userId) {
      throw new ApiError("Forbidden.", 403, "FORBIDDEN");
    }

    const updates: Partial<typeof courses.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.title !== undefined) updates.title = input.title;
    if (input.description !== undefined) updates.description = input.description;
    if (input.isPublished !== undefined) updates.isPublished = input.isPublished;
    if (input.outlineJson !== undefined) {
      updates.outlineJson = input.outlineJson;
      updates.chapterCount = input.outlineJson.chapters.length;
    }

    const [updated] = await db
      .update(courses)
      .set(updates)
      .where(eq(courses.id, courseId))
      .returning();

    return NextResponse.json({ course: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ courseId: string }> },
) {
  try {
    const session = await requireSession();
    const { courseId } = await context.params;
    assertValidCourseId(courseId);

    const db = getDb();
    const [existing] = await db
      .select({ id: courses.id, userId: courses.userId })
      .from(courses)
      .where(eq(courses.id, courseId))
      .limit(1);

    if (!existing) {
      throw new ApiError("Course not found.", 404, "NOT_FOUND");
    }
    if (existing.userId !== session.userId) {
      throw new ApiError("Forbidden.", 403, "FORBIDDEN");
    }

    await db.delete(courses).where(eq(courses.id, courseId));
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
