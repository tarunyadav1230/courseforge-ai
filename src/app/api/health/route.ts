import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { isAiConfigured } from "@/lib/ai/provider";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "courseforge-ai",
    timestamp: new Date().toISOString(),
    checks: {
      databaseConfigured: isDatabaseConfigured(),
      aiConfigured: isAiConfigured(),
      youtubeConfigured: Boolean(process.env.YOUTUBE_API_KEY?.trim()),
    },
  });
}
