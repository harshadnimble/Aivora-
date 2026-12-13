import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_REFRESH_AGE_MS,
  SESSION_TTL_MS,
  signSessionToken,
  verifySessionToken,
} from "@/lib/sessionToken";

export const runtime = "nodejs";

export async function GET() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    return NextResponse.json(
      { user: null },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const res = NextResponse.json(
    {
      user: {
        id: session.userId,
        email: session.email,
        role: session.role,
        signedInAt: session.signedInAt,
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
