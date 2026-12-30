import { asc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { chapters, courses } from "@/db/schema";
import { buildChapterContentPrompt } from "@/lib/ai/prompts";
import { generateStructuredJson } from "@/lib/ai/provider";
import { aiChapterContentSchema } from "@/lib/ai/schemas";
import { requireSession } from "@/lib/auth";
import { ApiError, handleApiError } from "@/lib/errors";
import { checkRateLimit } from "@/lib/rate-limit";
import { assertValidUuid } from "@/lib/validators";
import { searchYouTubeVideo } from "@/lib/youtube";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ courseId: string }> },
) {
  try {
    const session = await requireSession();
    const { courseId } = await context.params;
    assertValidUuid(courseId, "course ID");

    const limit = checkRateLimit(`gen-chapters:${session.userId}`, 5, 60_000);
    if (!limit.allowed) {
      throw new ApiError(
        "Please wait a minute before generating more chapters.",
        429,
        "RATE_LIMITED",
      );
    }

    const db = getDb();
    const [course] = await db
      .select()
      .from(courses)
      .where(eq(courses.id, courseId))
      .limit(1);

    if (!course) {
      throw new ApiError("Course not found.", 404, "NOT_FOUND");
    }
    if (course.userId !== session.userId) {
      throw new ApiError("Forbidden.", 403, "FORBIDDEN");
    }

    const outlineChapters = course.outlineJson.chapters;
    const existingChapters = await db
      .select()
      .from(chapters)
      .where(eq(chapters.courseId, courseId))
      .orderBy(asc(chapters.chapterIndex));

    const results: Array<{
      chapterId: string;
      title: string;
      status: "generated" | "failed";
      error?: string;
    }> = [];

    for (const ch of existingChapters) {
      const outlineMatch = outlineChapters.find(
        (o) => o.index === ch.chapterIndex,
      );

      try {
        const [content, video] = await Promise.all([
          generateStructuredJson(aiChapterContentSchema, {
            userPrompt: buildChapterContentPrompt({
              courseTitle: course.title,
              difficulty: course.difficulty,
              chapterTitle: ch.title,
              chapterSummary: ch.summary,
              learningObjectives: outlineMatch?.learningObjectives ?? [
                ch.summary,
              ],
            }),
            temperature: 0.6,
            maxTokens: 4096,
          }),
          course.includeVideo
            ? searchYouTubeVideo(`${ch.title} ${course.category} tutorial`)
            : Promise.resolve(null),
        ]);

        await db
          .update(chapters)
          .set({
            contentJson: content,
            videoId: video?.videoId ?? ch.videoId,
            videoTitle: video?.title ?? ch.videoTitle,
            generatedAt: new Date(),
          })
          .where(eq(chapters.id, ch.id));

        results.push({
          chapterId: ch.id,
          title: ch.title,
          status: "generated",
        });
      } catch (err) {
        if (err instanceof ApiError && err.code === "AI_NOT_CONFIGURED") {
          throw err;
        }
        results.push({
          chapterId: ch.id,
          title: ch.title,
          status: "failed",
          error: err instanceof Error ? err.message : "Generation failed",
        });
      }
    }

    await db
      .update(courses)
      .set({ updatedAt: new Date() })
      .where(eq(courses.id, courseId));

    return NextResponse.json({ results });
  } catch (error) {
    return handleApiError(error);
  }
}
