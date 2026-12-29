import { desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { courses, users } from "@/db/schema";
import { handleApiError } from "@/lib/errors";

export async function GET(req: NextRequest) {
  try {
    const db = getDb();
    const category = req.nextUrl.searchParams.get("category")?.trim();
    const search = req.nextUrl.searchParams.get("q")?.trim().toLowerCase();

    const rows = await db
      .select({
        id: courses.id,
        title: courses.title,
        description: courses.description,
        category: courses.category,
        difficulty: courses.difficulty,
        duration: courses.duration,
        chapterCount: courses.chapterCount,
        bannerUrl: courses.bannerUrl,
        createdAt: courses.createdAt,
        authorName: users.name,
      })
      .from(courses)
      .innerJoin(users, eq(courses.userId, users.id))
      .where(eq(courses.isPublished, true))
      .orderBy(desc(courses.createdAt))
      .limit(50);

    const filtered = rows.filter((course) => {
      if (category && category !== "All" && course.category !== category) {
        return false;
      }
      if (search) {
        const haystack = `${course.title} ${course.description} ${course.category}`.toLowerCase();
        return haystack.includes(search);
      }
      return true;
    });

    return NextResponse.json({ courses: filtered });
  } catch (error) {
    return handleApiError(error);
  }
}
