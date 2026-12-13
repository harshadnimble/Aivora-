import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/adminAuth";
import { localGetUserHistory } from "@/lib/localAuthDb";
import {
  getSupabaseAdmin,
  isSupabaseConfigured,
  type DbLoginActivity,
  type DbUser,
} from "@/lib/supabaseServer";

export const runtime = "nodejs";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  }
  if (!isSupabaseConfigured()) {
    const localData = await localGetUserHistory(session.userId);
    return NextResponse.json(localData, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const supabase = getSupabaseAdmin();
  const [userRes, activityRes] = await Promise.all([
    supabase
      .from("users")
      .select(
        "id, email, full_name, avatar_url, google_id, auth_provider, email_verified, created_at, last_login_at, login_count, account_status, role",
      )
      .eq("id", session.userId)
      .maybeSingle<DbUser>(),
    supabase
      .from("login_activity")
      .select(
        "id, user_id, email, login_at, login_type, login_method, device_type, browser, os, location, status",
      )
      .eq("user_id", session.userId)
      .order("login_at", { ascending: false })
      .limit(25)
      .returns<Omit<DbLoginActivity, "ip_address">[]>(),
  ]);

  if (userRes.error || activityRes.error) {
    const error = userRes.error || activityRes.error;
    console.error("[CodePalette] Account history query failed:", error?.message);
    return NextResponse.json(
      { error: "Could not load your login records. Please try again later." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { user: userRes.data ?? null, activity: activityRes.data ?? [] },
    { headers: { "Cache-Control": "no-store" } },
  );
}
