import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { chapterProgress, chapters, courses } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { ApiError, handleApiError } from "@/lib/errors";
import { assertValidUuid } from "@/lib/validators";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ courseId: string; chapterId: string }> },
) {
  try {
    const session = await requireSession();
    const { courseId, chapterId } = await context.params;
    assertValidUuid(courseId, "course ID");
    assertValidUuid(chapterId, "chapter ID");

    const body = (await req.json().catch(() => ({}))) as {
      completed?: boolean;
    };
    const completed = body.completed !== false;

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

    const [chapter] = await db
      .select({ id: chapters.id })
      .from(chapters)
      .where(and(eq(chapters.id, chapterId), eq(chapters.courseId, courseId)))
      .limit(1);

    if (!chapter) {
      throw new ApiError("Chapter not found.", 404, "NOT_FOUND");
    }

    if (completed) {
      await db
        .insert(chapterProgress)
        .values({
          userId: session.userId,
          courseId,
          chapterId,
        })
        .onConflictDoNothing();
    } else {
      await db
        .delete(chapterProgress)
        .where(
          and(
            eq(chapterProgress.userId, session.userId),
            eq(chapterProgress.chapterId, chapterId),
          ),
        );
    }

    return NextResponse.json({ chapterId, completed });
  } catch (error) {
    return handleApiError(error);
  }
}
