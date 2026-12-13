export interface UserSession {
  id?: string;
  email: string;
  name?: string | null;
  avatarUrl?: string | null;
  role?: "user" | "admin";
  provider: "email-otp" | "google";
  signedInAt: string;
}

export const USER_STORAGE = "aivora_user_session";
export const AUTH_EVENT = "aivora-auth-change";

export function getUserSession(): UserSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(USER_STORAGE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserSession>;
    if (typeof parsed.email === "string" && parsed.email.trim()) {
      return {
        id: parsed.id,
        email: parsed.email,
        name: parsed.name ?? null,
        avatarUrl: parsed.avatarUrl ?? null,
        role: parsed.role,
        provider: parsed.provider ?? "email-otp",
        signedInAt: parsed.signedInAt ?? "",
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function setUserSession(session: UserSession | null) {
  if (typeof window === "undefined") return;
  if (session) {
    window.localStorage.setItem(USER_STORAGE, JSON.stringify(session));
  } else {
    window.localStorage.removeItem(USER_STORAGE);
  }
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export async function syncServerSession(): Promise<UserSession | null> {
  try {
    const res = await fetch("/api/auth/session", { cache: "no-store" });
    if (!res.ok) return getUserSession();
    const data = (await res.json()) as {
      user?: {
        id: string;
        email: string;
        role: "user" | "admin";
        signedInAt: string;
        name?: string | null;
        avatarUrl?: string | null;
        provider?: "email-otp" | "google";
      } | null;
    };
    const next: UserSession | null = data.user
      ? {
          id: data.user.id,
          email: data.user.email,
          role: data.user.role,
          name: data.user.name,
          avatarUrl: data.user.avatarUrl,
          provider: data.user.provider ?? "email-otp",
          signedInAt: data.user.signedInAt,
        }
      : null;
    setUserSession(next);
    return next;
  } catch {
    return getUserSession();
  }
}

export async function signOutSession(): Promise<void> {
  try {
    await fetch("/api/auth/session", { method: "DELETE" });
  } catch {
    // Clear local state regardless
  }
  setUserSession(null);
}
