import { desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { YoutubeTranscript } from "youtube-transcript";
import { getDb } from "@/db";
import { videoAnalyses } from "@/db/schema";
import { buildVideoAnalysisPrompt } from "@/lib/ai/prompts";
import { generateStructuredJson } from "@/lib/ai/provider";
import { aiVideoAnalysisSchema } from "@/lib/ai/schemas";
import { requireSession } from "@/lib/auth";
import { ApiError, handleApiError } from "@/lib/errors";
import { checkRateLimit } from "@/lib/rate-limit";
import { videoAnalysisSchema } from "@/lib/validators";
import { extractYouTubeVideoId } from "@/lib/youtube";

export async function GET() {
  try {
    const session = await requireSession();
    const db = getDb();

    const rows = await db
      .select()
      .from(videoAnalyses)
      .where(eq(videoAnalyses.userId, session.userId))
      .orderBy(desc(videoAnalyses.createdAt))
      .limit(20);

    return NextResponse.json({ analyses: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession();
    const limit = checkRateLimit(`video-intel:${session.userId}`, 6, 60_000);
    if (!limit.allowed) {
      throw new ApiError(
        "Rate limit reached for Video Studio. Please wait a minute.",
        429,
        "RATE_LIMITED",
      );
    }

    const body = await req.json();
    const input = videoAnalysisSchema.parse(body);
    const videoId = extractYouTubeVideoId(input.youtubeUrl);

    if (!videoId) {
      throw new ApiError(
        "Could not extract a valid YouTube video ID from that URL.",
        400,
        "INVALID_VIDEO_URL",
      );
    }

    let transcriptText = "";
    try {
      const segments = await YoutubeTranscript.fetchTranscript(videoId);
      transcriptText = segments.map((s) => s.text).join(" ");
    } catch {
      throw new ApiError(
        "No public transcript is available for this video. Try a video with captions enabled.",
        422,
        "TRANSCRIPT_UNAVAILABLE",
      );
    }

    if (transcriptText.trim().length < 40) {
      throw new ApiError(
        "The video transcript is too short to generate study notes.",
        422,
        "TRANSCRIPT_TOO_SHORT",
      );
    }

    const analysis = await generateStructuredJson(aiVideoAnalysisSchema, {
      userPrompt: buildVideoAnalysisPrompt({
        title: `YouTube Video (${videoId})`,
        transcript: transcriptText,
      }),
      temperature: 0.4,
      maxTokens: 3000,
    });

    const db = getDb();
    const [saved] = await db
      .insert(videoAnalyses)
      .values({
        userId: session.userId,
        youtubeUrl: input.youtubeUrl,
        videoId,
        title: analysis.keyConcepts[0]
          ? `Study Notes: ${analysis.keyConcepts[0]}`
          : `YouTube Analysis (${videoId})`,
        analysisJson: analysis,
      })
      .returning();

    return NextResponse.json({ analysis: saved }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
