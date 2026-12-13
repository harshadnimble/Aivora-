import { NextResponse } from "next/server";
import {
  OTP_COOKIE,
  OTP_TTL_MS,
  createOtpChallengeToken,
  generateOtpCode,
  isValidEmail,
  normalizeEmail,
  sendOtpEmail,
} from "@/lib/otpAuth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: { email?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const email = normalizeEmail(body.email ?? "");
  if (!isValidEmail(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  const otp = generateOtpCode();
  const challengeToken = createOtpChallengeToken(email, otp);

  try {
    await sendOtpEmail(email, otp);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not send verification email.";
    const status = /not configured/i.test(message) ? 503 : 502;
    return NextResponse.json({ error: message }, { status });
  }

  const res = NextResponse.json(
    { ok: true, email },
    { headers: { "Cache-Control": "no-store" } },
  );
  res.cookies.set(OTP_COOKIE, challengeToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(OTP_TTL_MS / 1000),
  });
  return res;
}
