import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  OTP_COOKIE,
  OTP_TTL_MS,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  createSessionToken,
  isValidEmail,
  normalizeEmail,
  sendAdminLoginAlert,
  verifyOtpChallengeToken,
} from "@/lib/otpAuth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: { email?: string; otp?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const email = normalizeEmail(body.email ?? "");
  const otp = (body.otp ?? "").trim();

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }
  if (!/^\d{6}$/.test(otp)) {
    return NextResponse.json(
      { error: "Please enter the 6-digit verification code." },
      { status: 400 },
    );
  }

  const cookieStore = cookies();
  const challengeToken = cookieStore.get(OTP_COOKIE)?.value;
  const verification = verifyOtpChallengeToken(challengeToken, email, otp);

  if (!verification.ok) {
    const res = NextResponse.json(
      { error: verification.error },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
    if (verification.nextToken) {
      res.cookies.set(OTP_COOKIE, verification.nextToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: Math.floor(OTP_TTL_MS / 1000),
      });
    } else {
      res.cookies.delete(OTP_COOKIE);
    }
    return res;
  }

  const { token, session } = createSessionToken(verification.email);

  const forwardedFor = req.headers.get("x-forwarded-for");
  const ip =
    forwardedFor?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "Unknown";
  const userAgent = req.headers.get("user-agent") || "Unknown";

  try {
    await sendAdminLoginAlert({
      userEmail: session.email,
      signedInAt: session.signedInAt,
      ip,
      userAgent,
    });
  } catch (err) {
    console.error("Failed to send admin login alert:", err);
  }

  const res = NextResponse.json(
    {
      ok: true,
      user: { email: session.email, signedInAt: session.signedInAt },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
  res.cookies.delete(OTP_COOKIE);
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
  return res;
}
