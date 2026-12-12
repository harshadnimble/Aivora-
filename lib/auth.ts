export interface UserSession {
  email: string;
  provider: "email" | "google" | "facebook" | "apple";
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
        email: parsed.email,
        provider: parsed.provider ?? "email",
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
