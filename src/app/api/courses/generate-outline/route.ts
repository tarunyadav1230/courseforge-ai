import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { chapters, courses } from "@/db/schema";
import { buildCourseOutlinePrompt } from "@/lib/ai/prompts";
import { generateStructuredJson } from "@/lib/ai/provider";
import { aiCourseOutlineSchema } from "@/lib/ai/schemas";
import { requireSession } from "@/lib/auth";
import { ApiError, handleApiError } from "@/lib/errors";
import { checkRateLimit } from "@/lib/rate-limit";
import { generateOutlineSchema } from "@/lib/validators";

const DEFAULT_BANNERS: Record<string, string> = {
  Programming:
    "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=1200&q=80",
  "AI & Data Science":
    "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80",
  "Web Development":
    "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80",
  "Cloud & DevOps":
    "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80",
  "Design & UX":
    "https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=1200&q=80",
  "Business & Career":
    "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80",
};

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession();
    const limit = checkRateLimit(`outline:${session.userId}`, 10, 60_000);
    if (!limit.allowed) {
      throw new ApiError(
        "Rate limit reached for course outline generation. Please wait a minute.",
        429,
        "RATE_LIMITED",
      );
    }

    const body = await req.json();
    const input = generateOutlineSchema.parse(body);

    const outline = await generateStructuredJson(aiCourseOutlineSchema, {
      userPrompt: buildCourseOutlinePrompt(input),
      temperature: 0.6,
      maxTokens: 4096,
    });

    // Normalize chapter indices sequentially
    const normalizedChapters = outline.chapters.map((ch, idx) => ({
      ...ch,
      index: idx,
    }));
    const normalizedOutline = {
      ...outline,
      category: input.category,
      difficulty: input.difficulty,
      chapters: normalizedChapters,
    };

    const db = getDb();
    const [course] = await db
      .insert(courses)
      .values({
        userId: session.userId,
        title: normalizedOutline.title,
        description: normalizedOutline.description,
        topic: input.topic,
        category: input.category,
        difficulty: input.difficulty,
        duration: normalizedOutline.estimatedDuration,
        includeVideo: input.includeVideo,
        bannerUrl:
          DEFAULT_BANNERS[input.category] ?? DEFAULT_BANNERS.Programming,
        isPublished: false,
        chapterCount: normalizedChapters.length,
        outlineJson: normalizedOutline,
      })
      .returning();

    if (!course) {
      throw new ApiError("Failed to save generated course.", 500);
    }

    await db.insert(chapters).values(
      normalizedChapters.map((ch) => ({
        courseId: course.id,
        chapterIndex: ch.index,
        title: ch.title,
        summary: ch.summary,
        durationMinutes: ch.durationMinutes,
      })),
    );

    return NextResponse.json({ course }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
