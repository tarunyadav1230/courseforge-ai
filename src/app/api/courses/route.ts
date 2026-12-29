import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { courses } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";

export async function GET() {
  try {
    const session = await requireSession();
    const db = getDb();

    const rows = await db
      .select({
        id: courses.id,
        title: courses.title,
        description: courses.description,
        topic: courses.topic,
        category: courses.category,
        difficulty: courses.difficulty,
        duration: courses.duration,
        includeVideo: courses.includeVideo,
        bannerUrl: courses.bannerUrl,
        isPublished: courses.isPublished,
        chapterCount: courses.chapterCount,
        createdAt: courses.createdAt,
        updatedAt: courses.updatedAt,
      })
      .from(courses)
      .where(eq(courses.userId, session.userId))
      .orderBy(desc(courses.updatedAt));

    return NextResponse.json({ courses: rows });
  } catch (error) {
    return handleApiError(error);
  }
}
