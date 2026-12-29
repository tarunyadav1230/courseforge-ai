import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { attachSessionCookie, hashPassword } from "@/lib/auth";
import { ApiError, handleApiError } from "@/lib/errors";
import { checkRateLimit } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") ?? "local";
    const limit = checkRateLimit(`register:${ip}`, 10, 60_000);
    if (!limit.allowed) {
      throw new ApiError(
        "Too many registration attempts. Please try again later.",
        429,
        "RATE_LIMITED",
      );
    }

    const body = await req.json();
    const input = registerSchema.parse(body);

    const db = getDb();
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);

    if (existing.length > 0) {
      throw new ApiError(
        "An account with this email already exists.",
        409,
        "EMAIL_TAKEN",
      );
    }

    const passwordHash = hashPassword(input.password);
    const [created] = await db
      .insert(users)
      .values({
        name: input.name,
        email: input.email,
        passwordHash,
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
      });

    if (!created) {
      throw new ApiError("Could not create account.", 500);
    }

    const response = NextResponse.json({ user: created }, { status: 201 });
    await attachSessionCookie(response, {
      userId: created.id,
      email: created.email,
      name: created.name,
      role: created.role,
    });
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
