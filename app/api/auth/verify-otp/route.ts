import { NextResponse } from "next/server";
import { extractRequestContext } from "@/lib/deviceParser";
import {
  isEmailDeliveryConfigured,
  sendAdminLoginNotification,
} from "@/lib/emailService";
import {
  isValidEmail,
  normalizeEmail,
  verifyAndConsumeOtp,
} from "@/lib/otpService";
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  signSessionToken,
} from "@/lib/sessionToken";
import { recordSuccessfulLogin } from "@/lib/supabaseServer";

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

  try {
    const verified = await verifyAndConsumeOtp({ email, otp });
    if (!verified.ok) {
      return NextResponse.json(
        { error: verified.error },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    const context = extractRequestContext(req);
    const { user, event, loginType } = await recordSuccessfulLogin(
      verified.email,
      context,
      true,
    );

    const { token, session } = await signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      signedInAt: event.login_at,
    });

    if (isEmailDeliveryConfigured()) {
      try {
        await sendAdminLoginNotification({
          userEmail: user.email,
          userName: user.full_name ?? "Not provided",
          userId: user.id,
          loginAtIso: event.login_at,
          accountCreatedAtIso: user.created_at,
          loginType,
          loginMethod: "Email OTP",
          deviceType: context.deviceType,
          browser: context.browser,
          os: context.os,
          location: context.location,
          eventId: event.id,
        });
      } catch (err) {
        console.error("[CodePalette] Admin login notification failed:", err);
      }
    }

    const res = NextResponse.json(
      {
        ok: true,
        user: {
          id: user.id,
          email: session.email,
          role: session.role,
          signedInAt: session.signedInAt,
          loginCount: user.login_count,
          loginType,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );

    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
    });
    return res;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not complete sign-in.";
    const status = /suspended/i.test(message) ? 403 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
