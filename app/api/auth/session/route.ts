import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/adminAuth";
import { localGetUserById } from "@/lib/localAuthDb";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabaseServer";
import {
  SESSION_COOKIE,
  SESSION_REFRESH_AGE_MS,
  SESSION_TTL_MS,
  signSessionToken,
} from "@/lib/sessionToken";

export const runtime = "nodejs";

export async function GET() {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json(
      { user: null },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  let userProfile: {
    full_name?: string | null;
    avatar_url?: string | null;
    auth_provider?: "google" | "email-otp";
  } | null = null;
  if (isSupabaseConfigured()) {
    const { data } = await getSupabaseAdmin()
      .from("users")
      .select("full_name, avatar_url, auth_provider")
      .eq("id", session.userId)
      .maybeSingle<{
        full_name: string | null;
        avatar_url: string | null;
        auth_provider: "google" | "email-otp";
      }>();
    userProfile = data;
  } else {
    userProfile = await localGetUserById(session.userId);
  }

  const res = NextResponse.json(
    {
      user: {
        id: session.userId,
        email: session.email,
        role: session.role,
        signedInAt: session.signedInAt,
        name: userProfile?.full_name ?? null,
        avatarUrl: userProfile?.avatar_url ?? null,
        provider: userProfile?.auth_provider ?? "email-otp",
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );

  // Sliding session refresh when session is older than 24h
  if (Date.now() - session.issuedAt > SESSION_REFRESH_AGE_MS) {
    const refreshed = await signSessionToken({
      userId: session.userId,
      email: session.email,
      role: session.role,
      signedInAt: session.signedInAt,
    });
    res.cookies.set(SESSION_COOKIE, refreshed.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
    });
  }

  return res;
}

export async function DELETE() {
  const res = NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
  res.cookies.delete(SESSION_COOKIE);
  res.cookies.delete("aivora_google_state");
  return res;
}
