import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ParsedRequestContext } from "@/lib/deviceParser";
import { localRecordSuccessfulLogin } from "@/lib/localAuthDb";
import { isAdminEmail } from "@/lib/sessionToken";

export interface DbUser {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  google_id: string | null;
  auth_provider: "google" | "email-otp";
  email_verified: boolean;
  created_at: string;
  last_login_at: string | null;
  login_count: number;
  account_status: "active" | "suspended";
  role: "user" | "admin";
}

export interface DbLoginActivity {
  id: string;
  user_id: string;
  email: string;
  login_at: string;
  login_type: "new" | "returning";
  login_method: "Google" | "Email OTP" | "Email";
  device_type: string;
  browser: string;
  os: string;
  ip_address: string | null;
  location: string | null;
  status: "success" | "failed";
}

export interface LoginProfile {
  fullName?: string | null;
  avatarUrl?: string | null;
  googleId?: string | null;
  authProvider?: "google" | "email-otp";
  loginMethod?: "Google" | "Email OTP" | "Email";
}

function getSupabaseUrl(): string {
  return (
    process.env.SUPABASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    ""
  );
}

function getServiceRoleKey(): string {
  return process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getServiceRoleKey());
}

export function getSupabaseAdmin(): SupabaseClient {
  const url = getSupabaseUrl();
  const key = getServiceRoleKey();
  if (!url || !key) {
    throw new Error(
      "Supabase is not configured. Set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in your environment variables.",
    );
  }
  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function ensureSupabaseAuthUserId(
  supabase: SupabaseClient,
  email: string,
): Promise<string> {
  const normalized = email.trim().toLowerCase();
  const { data: created, error: createErr } =
    await supabase.auth.admin.createUser({
      email: normalized,
      email_confirm: true,
    });

  if (!createErr && created.user?.id) {
    return created.user.id;
  }

  // If the auth user already exists, locate them in Supabase Auth.
  let page = 1;
  while (page <= 10) {
    const { data: listed, error: listErr } =
      await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (listErr || !listed?.users?.length) break;
    const match = listed.users.find(
      (u) => u.email?.toLowerCase() === normalized,
    );
    if (match?.id) return match.id;
    if (listed.users.length < 200) break;
    page += 1;
  }

  throw new Error(
    createErr?.message || "Could not provision Supabase Auth user record.",
  );
}

export async function recordSuccessfulLogin(
  email: string,
  context: ParsedRequestContext,
  emailVerified = true,
  profile: LoginProfile = {},
): Promise<{
  user: DbUser;
  event: DbLoginActivity;
  loginType: "New User" | "Returning User";
}> {
  if (!isSupabaseConfigured()) {
    return localRecordSuccessfulLogin(email, context, emailVerified, profile);
  }

  const supabase = getSupabaseAdmin();
  const normalized = email.trim().toLowerCase();
  const nowIso = new Date().toISOString();
  const expectedRole: "admin" | "user" = isAdminEmail(normalized)
    ? "admin"
    : "user";

  const { data: existing, error: fetchErr } = await supabase
    .from("users")
    .select("*")
    .eq("email", normalized)
    .maybeSingle<DbUser>();

  if (fetchErr) {
    throw new Error(`Database error loading user: ${fetchErr.message}`);
  }

  if (existing && existing.account_status === "suspended") {
    throw new Error("This account has been suspended.");
  }

  let user: DbUser;
  let isNewUser = false;

  if (!existing) {
    isNewUser = true;
    const authUserId = await ensureSupabaseAuthUserId(supabase, normalized);
    const { data: inserted, error: insertErr } = await supabase
      .from("users")
      .insert({
        id: authUserId,
        email: normalized,
        full_name: profile.fullName ?? null,
        avatar_url: profile.avatarUrl ?? null,
        google_id: profile.googleId ?? null,
        auth_provider: profile.authProvider ?? "email-otp",
        email_verified: true,
        created_at: nowIso,
        last_login_at: nowIso,
        login_count: 1,
        account_status: "active",
        role: expectedRole,
      })
      .select("*")
      .single<DbUser>();

    if (insertErr || !inserted) {
      throw new Error(
        `Database error creating user: ${insertErr?.message || "unknown error"}`,
      );
    }
    user = inserted;
  } else {
    const { data: updated, error: updateErr } = await supabase
      .from("users")
      .update({
        email_verified: true,
        ...(profile.fullName ? { full_name: profile.fullName } : {}),
        ...(profile.avatarUrl ? { avatar_url: profile.avatarUrl } : {}),
        ...(profile.googleId ? { google_id: profile.googleId } : {}),
        ...(profile.authProvider ? { auth_provider: profile.authProvider } : {}),
        last_login_at: nowIso,
        login_count: (existing.login_count || 0) + 1,
        role: expectedRole,
      })
      .eq("id", existing.id)
      .select("*")
      .single<DbUser>();

    if (updateErr || !updated) {
      throw new Error(
        `Database error updating user: ${updateErr?.message || "unknown error"}`,
      );
    }
    user = updated;
  }

  const loginTypeDb = isNewUser ? "new" : "returning";
  const { data: event, error: eventErr } = await supabase
    .from("login_activity")
    .insert({
      user_id: user.id,
      email: normalized,
      login_at: nowIso,
      login_type: loginTypeDb,
      login_method:
        profile.loginMethod || (profile.authProvider === "google" ? "Google" : "Email OTP"),
      device_type: context.deviceType,
      browser: context.browser,
      os: context.os,
      ip_address: context.ipAddress,
      location: context.location,
      status: "success",
    })
    .select("*")
    .single<DbLoginActivity>();

  if (eventErr || !event) {
    throw new Error(
      `Database error recording login activity: ${eventErr?.message || "unknown error"}`,
    );
  }

  return {
    user,
    event,
    loginType: isNewUser ? "New User" : "Returning User",
  };
}
