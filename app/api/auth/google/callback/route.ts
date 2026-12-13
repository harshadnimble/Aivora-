import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { extractRequestContext, getAppOrigin } from "@/lib/deviceParser";
import {
  isEmailDeliveryConfigured,
  sendAdminLoginNotification,
} from "@/lib/emailService";
import {
  GOOGLE_STATE_COOKIE,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  signSessionToken,
} from "@/lib/sessionToken";
import { recordSuccessfulLogin } from "@/lib/supabaseServer";

export const runtime = "nodejs";

function safeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

export async function GET(req: Request) {
  const origin = getAppOrigin(req);
  const url = new URL(req.url);
  const oauthError = url.searchParams.get("error");
  const code = url.searchParams.get("code") ?? "";
  const state = url.searchParams.get("state") ?? "";

  const redirectError = (codeName: string) => {
    const res = NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(codeName)}`, origin),
    );
    res.cookies.delete(GOOGLE_STATE_COOKIE);
    return res;
  };

  if (oauthError) {
    return redirectError(
      oauthError === "access_denied" ? "google_cancelled" : "google_failed",
    );
  }

  const storedState = cookies().get(GOOGLE_STATE_COOKIE)?.value ?? "";
  if (!code || !safeEqual(state, storedState)) {
    return redirectError("google_invalid_state");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return redirectError("google_not_configured");
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });

    if (!tokenRes.ok) {
      return redirectError("google_failed");
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return redirectError("google_failed");
    }

    const userRes = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
        cache: "no-store",
      },
    );
    if (!userRes.ok) {
      return redirectError("google_failed");
    }

    const profile = (await userRes.json()) as {
      email?: string;
      email_verified?: boolean;
    };
    if (!profile.email || profile.email_verified === false) {
      return redirectError("google_unverified_email");
    }

    const context = extractRequestContext(req);
    const { user, event, loginType } = await recordSuccessfulLogin(
      profile.email,
      context,
    );

    const { token } = await signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      signedInAt: event.login_at,
    });

    if (isEmailDeliveryConfigured()) {
      void sendAdminLoginNotification({
        userEmail: user.email,
        userId: user.id,
        loginAtIso: event.login_at,
        accountCreatedAtIso: user.created_at,
        loginType,
        deviceType: context.deviceType,
        browser: context.browser,
        os: context.os,
        location: context.location,
        eventId: event.id,
      }).catch((err) => {
        console.error("[CodePalette] Admin login notification failed:", err);
      });
    }

    const res = NextResponse.redirect(new URL("/", origin));
    res.cookies.delete(GOOGLE_STATE_COOKIE);
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
    });
    return res;
  } catch {
    return redirectError("google_failed");
  }
}
