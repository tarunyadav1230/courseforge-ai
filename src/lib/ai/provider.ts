import Groq from "groq-sdk";
import { GoogleGenerativeAI } from "@google/generative-ai";
import type { z } from "zod";
import { ApiError } from "@/lib/errors";
import { stripOuterQuotes } from "@/lib/utils";
import { extractJsonFromText } from "./json";

export interface AiCompletionOptions {
  systemPrompt?: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
}

const DEFAULT_SYSTEM_PROMPT =
  "You are CourseForge AI, an expert instructional designer. Always respond with strict, valid JSON matching the requested schema.";

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getGroqConfig() {
  return {
    apiKey: stripOuterQuotes(process.env.GROQ_API_KEY),
    primaryModel:
      stripOuterQuotes(process.env.GROQ_PRIMARY_MODEL) ||
      "llama-3.3-70b-versatile",
    fallbackModel:
      stripOuterQuotes(process.env.GROQ_FALLBACK_MODEL) ||
      "llama-3.1-8b-instant",
  };
}

function getGeminiConfig() {
  return {
    apiKey: stripOuterQuotes(process.env.GEMINI_API_KEY),
    model: stripOuterQuotes(process.env.GEMINI_MODEL) || "gemini-2.0-flash",
  };
}

export function isAiConfigured(): boolean {
  return Boolean(getGroqConfig().apiKey || getGeminiConfig().apiKey);
}

async function callGroq(
  apiKey: string,
  model: string,
  options: AiCompletionOptions,
): Promise<string> {
  const client = new Groq({ apiKey });
  const completion = await client.chat.completions.create({
    model,
    temperature: options.temperature ?? 0.6,
    max_tokens: options.maxTokens ?? 4096,
    messages: [
      {
        role: "system",
        content: options.systemPrompt ?? DEFAULT_SYSTEM_PROMPT,
      },
      { role: "user", content: options.userPrompt },
    ],
  });
  return completion.choices[0]?.message?.content ?? "";
}

async function callGemini(
  apiKey: string,
  modelName: string,
  options: AiCompletionOptions,
): Promise<string> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      temperature: options.temperature ?? 0.6,
      maxOutputTokens: options.maxTokens ?? 4096,
    },
  });
  const combinedPrompt = `${options.systemPrompt ?? DEFAULT_SYSTEM_PROMPT}\n\n${options.userPrompt}`;
  const result = await model.generateContent(combinedPrompt);
  return result.response.text();
}

/**
 * Generates raw text from configured server-side AI providers with automatic
 * model fallback (Groq primary -> Groq fallback -> Gemini fallback).
 */
export async function generateRawCompletion(
  options: AiCompletionOptions,
): Promise<string> {
  const groq = getGroqConfig();
  const gemini = getGeminiConfig();
  const errors: string[] = [];

  if (!groq.apiKey && !gemini.apiKey) {
    throw new ApiError(
      "No AI provider API key is configured. Add GROQ_API_KEY or GEMINI_API_KEY to your server environment.",
      503,
      "AI_NOT_CONFIGURED",
    );
  }

  const attempts: Array<{ name: string; run: () => Promise<string> }> = [];
  if (groq.apiKey) {
    attempts.push({
      name: `groq:${groq.primaryModel}`,
      run: () => callGroq(groq.apiKey!, groq.primaryModel, options),
    });
    if (groq.fallbackModel !== groq.primaryModel) {
      attempts.push({
        name: `groq:${groq.fallbackModel}`,
        run: () => callGroq(groq.apiKey!, groq.fallbackModel, options),
      });
    }
  }
  if (gemini.apiKey) {
    attempts.push({
      name: `gemini:${gemini.model}`,
      run: () => callGemini(gemini.apiKey!, gemini.model, options),
    });
  }

  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i]!;
    try {
      const output = await attempt.run();
      if (output.trim().length > 0) {
        return output;
      }
      errors.push(`${attempt.name}: empty response`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(`${attempt.name}: ${message}`);
      if (i < attempts.length - 1) {
        await sleep(500 * (i + 1));
      }
    }
  }

  console.error("[AI_PROVIDER_FAILURE]", errors);
  throw new ApiError(
    "All configured AI providers failed to respond. Please try again shortly.",
    502,
    "AI_PROVIDER_ERROR",
  );
}

/**
 * Generates and strictly validates a JSON response against a Zod schema,
 * retrying once on schema/parse mismatch.
 */
export async function generateStructuredJson<T extends z.ZodTypeAny>(
  schema: T,
  options: AiCompletionOptions,
): Promise<z.infer<T>> {
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await generateRawCompletion({
        ...options,
        userPrompt:
          attempt === 0
            ? options.userPrompt
            : `${options.userPrompt}\n\nIMPORTANT: Your previous response could not be parsed strictly. Return ONLY valid raw JSON matching the schema with no markdown code blocks.`,
      });
      const parsedJson = extractJsonFromText(raw);
      return schema.parse(parsedJson);
    } catch (err) {
      if (err instanceof ApiError && err.code === "AI_NOT_CONFIGURED") {
        throw err;
      }
      lastError = err;
    }
  }

  console.error("[AI_STRUCTURED_PARSE_ERROR]", lastError);
  throw new ApiError(
    "AI generated an invalid response structure. Please retry.",
    502,
    "AI_INVALID_OUTPUT",
  );
}
