import { describe, expect, it } from "vitest";
import { extractJsonFromText } from "@/lib/ai/json";
import { aiCourseOutlineSchema, aiQuizSchema } from "@/lib/ai/schemas";

describe("extractJsonFromText", () => {
  it("parses raw JSON cleanly", () => {
    const result = extractJsonFromText('{"title":"TS","ok":true}');
    expect(result).toEqual({ title: "TS", ok: true });
  });

  it("strips markdown json code fences", () => {
    const result = extractJsonFromText(
      '```json\n{"chapters":[{"index":0}]}\n```',
    );
    expect(result).toEqual({ chapters: [{ index: 0 }] });
  });

  it("extracts JSON surrounded by LLM preamble text", () => {
    const result = extractJsonFromText(
      'Here is your syllabus:\n{"title":"React","count":4}\nHope this helps!',
    );
    expect(result).toEqual({ title: "React", count: 4 });
  });

  it("throws on empty or non-JSON input", () => {
    expect(() => extractJsonFromText("   ")).toThrow();
    expect(() => extractJsonFromText("No JSON here")).toThrow();
  });
});

describe("AI output schemas", () => {
  it("validates a well-formed course outline", () => {
    const outline = {
      title: "TypeScript Fundamentals",
      description: "Learn practical TypeScript from scratch with real projects.",
      category: "Programming",
      difficulty: "beginner",
      estimatedDuration: "2 hours",
      prerequisites: ["Basic JavaScript"],
      chapters: [
        {
          index: 0,
          title: "Types and Inference",
          summary: "Understand primitive types, unions, and inference.",
          durationMinutes: 25,
          learningObjectives: ["Use union types", "Narrow types safely"],
        },
      ],
    };

    expect(aiCourseOutlineSchema.parse(outline).title).toBe(
      "TypeScript Fundamentals",
    );
  });

  it("rejects quiz questions without exactly 4 options", () => {
    const invalid = {
      questions: [
        {
          question: "What is TypeScript?",
          options: ["A superset of JS", "A database"],
          correctAnswer: "A superset of JS",
          explanation: "TS adds static typing to JS.",
        },
      ],
    };

    expect(() => aiQuizSchema.parse(invalid)).toThrow();
  });
});
