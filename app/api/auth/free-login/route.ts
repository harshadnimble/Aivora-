import { NextResponse } from "next/server";
import { extractRequestContext } from "@/lib/deviceParser";
import { isEmailDeliveryConfigured } from "@/lib/emailService";
import { isValidEmail, normalizeEmail } from "@/lib/otpService";
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  signSessionToken,
} from "@/lib/sessionToken";
import { recordSuccessfulLogin } from "@/lib/supabaseServer";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      { error: "Email sign-in is unavailable until an email verification provider is configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  // Never allow bypassing OTP once an email provider is configured.
  if (isEmailDeliveryConfigured()) {
    return NextResponse.json(
      { error: "OTP verification is required." },
      { status: 403 },
    );
  }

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

  try {
    const context = extractRequestContext(req);
    const { user, event, loginType } = await recordSuccessfulLogin(
      email,
      context,
      false,
      { authProvider: "email-otp", loginMethod: "Email" },
    );

    const { token, session } = await signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      signedInAt: event.login_at,
    });

    const res = NextResponse.json(
      {
        ok: true,
        mode: "free-local",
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
      secure: false,
      path: "/",
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
    });
    return res;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not complete free sign-in.";
    const status = /suspended/i.test(message) ? 403 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
