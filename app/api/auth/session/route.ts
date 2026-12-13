import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { OTP_COOKIE, SESSION_COOKIE, readSessionToken } from "@/lib/otpAuth";

export const runtime = "nodejs";

export async function GET() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  const session = readSessionToken(token);
  return NextResponse.json(
    {
      user: session
        ? { email: session.email, signedInAt: session.signedInAt }
        : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function DELETE() {
  const res = NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
  res.cookies.delete(SESSION_COOKIE);
  res.cookies.delete(OTP_COOKIE);
  return res;
}
