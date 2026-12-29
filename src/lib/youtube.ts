import { stripOuterQuotes } from "./utils";

export interface YouTubeVideoResult {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
}

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";

export function extractYouTubeVideoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = parsed.searchParams.get("v");
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;

      const match = parsed.pathname.match(/^\/(?:embed|shorts)\/([a-zA-Z0-9_-]{11})/);
      if (match?.[1]) return match[1];
    }

    return null;
  } catch {
    return null;
  }
}

export async function searchYouTubeVideo(
  query: string,
): Promise<YouTubeVideoResult | null> {
  const apiKey = stripOuterQuotes(process.env.YOUTUBE_API_KEY);
  if (!apiKey) {
    return null;
  }

  const url = new URL(`${YOUTUBE_API_BASE}/search`);
  url.searchParams.set("part", "snippet");
  url.searchParams.set("type", "video");
  url.searchParams.set("maxResults", "1");
  url.searchParams.set("order", "relevance");
  url.searchParams.set("videoEmbeddable", "true");
  url.searchParams.set("q", query);
  url.searchParams.set("key", apiKey);

  try {
    const response = await fetch(url.toString(), {
      next: { revalidate: 3600 },
    });

    if (!response.ok) {
      console.warn(
        `[YouTube] Search returned HTTP ${response.status} for query "${query}"`,
      );
      return null;
    }

    const data = (await response.json()) as {
      items?: Array<{
        id?: { videoId?: string };
        snippet?: {
          title?: string;
          channelTitle?: string;
          thumbnails?: { high?: { url?: string }; default?: { url?: string } };
        };
      }>;
    };

    const item = data.items?.[0];
    const videoId = item?.id?.videoId;
    if (!videoId) return null;

    return {
      videoId,
      title: item.snippet?.title ?? query,
      channelTitle: item.snippet?.channelTitle ?? "YouTube",
      thumbnailUrl:
        item.snippet?.thumbnails?.high?.url ??
        item.snippet?.thumbnails?.default?.url ??
        `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    };
  } catch (error) {
    console.warn("[YouTube] Failed to fetch video:", error);
    return null;
  }
}
