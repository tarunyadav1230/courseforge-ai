import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { signSessionToken, verifySessionToken } from "@/lib/session-token";
import { checkRateLimit, resetRateLimitStore } from "@/lib/rate-limit";
import { extractYouTubeVideoId } from "@/lib/youtube";
import {
  generateOutlineSchema,
  registerSchema,
  videoAnalysisSchema,
} from "@/lib/validators";

describe("authentication & crypto", () => {
  it("hashes and verifies passwords using salted scrypt", () => {
    const hash = hashPassword("StrongPass123!");
    expect(hash).toContain(":");
    expect(verifyPassword("StrongPass123!", hash)).toBe(true);
    expect(verifyPassword("WrongPass123!", hash)).toBe(false);
  });

  it("signs and verifies HMAC-SHA256 session tokens", async () => {
    const token = await signSessionToken({
      userId: "user-123",
      email: "dev@example.com",
      name: "Dev User",
      role: "learner",
    });

    const verified = await verifySessionToken(token);
    expect(verified?.userId).toBe("user-123");
    expect(verified?.email).toBe("dev@example.com");

    const tampered = `${token.slice(0, -2)}xx`;
    expect(await verifySessionToken(tampered)).toBeNull();
  });

  it("rejects expired session tokens", async () => {
    const token = await signSessionToken(
      {
        userId: "user-123",
        email: "dev@example.com",
        name: "Dev User",
        role: "learner",
      },
      -10,
    );
    expect(await verifySessionToken(token)).toBeNull();
  });
});

describe("rate limiter", () => {
  it("blocks requests exceeding the configured window limit", () => {
    resetRateLimitStore();
    expect(checkRateLimit("u1", 2, 10_000, 1000).allowed).toBe(true);
    expect(checkRateLimit("u1", 2, 10_000, 2000).allowed).toBe(true);
    expect(checkRateLimit("u1", 2, 10_000, 3000).allowed).toBe(false);
    expect(checkRateLimit("u1", 2, 10_000, 12_000).allowed).toBe(true);
  });
});

describe("validators & youtube URL parser", () => {
  it("extracts YouTube IDs from standard, short, embed, and shorts URLs", () => {
    expect(
      extractYouTubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    ).toBe("dQw4w9WgXcQ");
    expect(extractYouTubeVideoId("https://youtu.be/dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ",
    );
    expect(
      extractYouTubeVideoId("https://www.youtube.com/embed/dQw4w9WgXcQ"),
    ).toBe("dQw4w9WgXcQ");
    expect(
      extractYouTubeVideoId("https://www.youtube.com/shorts/dQw4w9WgXcQ"),
    ).toBe("dQw4w9WgXcQ");
    expect(extractYouTubeVideoId("https://example.com/video")).toBeNull();
  });

  it("validates register, outline, and video analysis inputs", () => {
    expect(
      registerSchema.parse({
        name: "Alex",
        email: "ALEX@EXAMPLE.COM",
        password: "password123",
      }).email,
    ).toBe("alex@example.com");

    expect(
      generateOutlineSchema.parse({
        topic: "Distributed Systems",
        category: "Cloud & DevOps",
        difficulty: "intermediate",
        chapterCount: 5,
      }).includeVideo,
    ).toBe(true);

    expect(() =>
      videoAnalysisSchema.parse({ youtubeUrl: "https://vimeo.com/12345" }),
    ).toThrow();
  });
});
