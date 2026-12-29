import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { chapterProgress, chapters } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { ApiError, handleApiError } from "@/lib/errors";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ courseId: string; chapterId: string }> },
) {
  try {
    const session = await requireSession();
    const { courseId, chapterId } = await context.params;
    const body = (await req.json().catch(() => ({}))) as {
      completed?: boolean;
    };
    const completed = body.completed !== false;

    const db = getDb();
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
