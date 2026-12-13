"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  X,
} from "lucide-react";
import {
  AUTH_EVENT,
  getUserSession,
  setUserSession,
  signOutSession,
  syncServerSession,
  type UserSession,
} from "@/lib/auth";

function AivoraMark() {
  return (
    <Link
      href="/"
      className="mb-5 inline-flex w-full items-center justify-center gap-2 transition-opacity hover:opacity-80"
    >
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="aivora-grad" x1="2" y1="26" x2="26" y2="2" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ec4899" />
            <stop offset="50%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
        </defs>
        <path
          d="M14 4.5C15.8 4.5 17.2 6.2 18.8 9.2L22.5 16.2C23.8 18.7 22.8 21.8 20.1 22.5C17.8 23.1 15.8 21.5 14 20.4C12.2 21.5 10.2 23.1 7.9 22.5C5.2 21.8 4.2 18.7 5.5 16.2L9.2 9.2C10.8 6.2 12.2 4.5 14 4.5Z"
          stroke="url(#aivora-grad)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9.6 15.6C11.4 14.3 16.6 14.3 18.4 15.6"
          stroke="url(#aivora-grad)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <span className="text-xl font-semibold tracking-tight text-[#1c1a16]">
        Aivora
      </span>
    </Link>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export interface SignIn2Props {
  onSuccess?: (session: UserSession) => void;
}

const SignIn2 = ({ onSuccess }: SignIn2Props = {}) => {
  const emailInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showTerms, setShowTerms] = useState(false);
  const [session, setSession] = useState<UserSession | null>(null);

  useEffect(() => {
    const sync = () => setSession(getUserSession());
    sync();
    void syncServerSession();
    window.addEventListener(AUTH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AUTH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const validateEmail = (value: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
  };

  async function sendOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setError("");
    setNotice("");

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !validateEmail(trimmedEmail)) {
      setError("Please enter a valid Gmail or email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not send verification code.");
        return;
      }
      setEmail(trimmedEmail);
      setOtp("");
      setStep("otp");
      setNotice(`A 6-digit OTP was sent to ${trimmedEmail}.`);
    } catch {
      setError("Network error while sending OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setError("");
    setNotice("");

    const cleanOtp = otp.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleanOtp)) {
      setError("Enter the 6-digit code sent to your email.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), otp: cleanOtp }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.user) {
        setError(data.error || "Verification failed. Please try again.");
        return;
      }

      const nextSession: UserSession = {
        email: data.user.email,
        provider: "email-otp",
        signedInAt: data.user.signedInAt,
      };
      setUserSession(nextSession);
      setSession(nextSession);
      setOtp("");
      setStep("email");
      onSuccess?.(nextSession);
    } catch {
      setError("Network error while verifying OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSwitchAccount() {
    setLoading(true);
    await signOutSession();
    setSession(null);
    setEmail("");
    setOtp("");
    setStep("email");
    setError("");
    setNotice("");
    setLoading(false);
  }

  function handleOpenWithGmail() {
    setError("");
    if (email.trim() && validateEmail(email)) {
      void sendOtp();
      return;
    }
    setNotice("Enter your Gmail address below to receive your sign-in OTP.");
    emailInputRef.current?.focus();
  }

  if (session) {
    return (
      <div className="flex w-full items-center justify-center">
        <div className="w-full max-w-[420px] rounded-3xl border border-[#ece8e0] bg-white p-7 text-center text-[#1c1a16] shadow-[0_14px_40px_-16px_rgba(28,26,22,0.12)] sm:p-9">
          <AivoraMark />
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="mb-1.5 text-2xl font-bold tracking-tight">
            Signed in
          </h2>
          <p className="mb-6 text-sm text-[#6b665f]">
            Verified account:{" "}
            <span className="font-medium text-[#1c1a16]">{session.email}</span>
          </p>

          <div className="flex flex-col gap-2.5">
            <Link
              href="/"
              className="w-full rounded-xl bg-gradient-to-b from-[#23284a] to-[#171b36] py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-110"
            >
              Go to workspace
            </Link>
            <button
              type="button"
              disabled={loading}
              onClick={handleSwitchAccount}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#e0dbd1] bg-white py-2.5 text-sm font-medium text-[#1c1a16] transition hover:bg-black/[0.03] disabled:opacity-60"
            >
              <LogOut className="h-4 w-4 text-[#6b665f]" />
              Sign in as another user
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full items-center justify-center">
      <div className="w-full max-w-[420px] rounded-3xl border border-[#ece8e0] bg-white p-7 text-[#1c1a16] shadow-[0_14px_40px_-16px_rgba(28,26,22,0.12)] sm:p-9">
        <AivoraMark />

        <h1 className="text-center text-[26px] font-bold tracking-tight text-[#1c1a16]">
          {step === "email" ? "Sign in to Aivora" : "Enter verification code"}
        </h1>
        <p className="mt-1.5 text-center text-sm text-[#6b665f]">
          {step === "email"
            ? "Choose a way to sign in and access your account"
            : `We sent a 6-digit OTP to ${email}`}
        </p>

        {step === "email" ? (
          <>
            <button
              type="button"
              disabled={loading}
              onClick={handleOpenWithGmail}
              className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#dcd7cd] bg-white px-4 py-2.5 text-sm font-medium text-[#1c1a16] shadow-[0_1px_2px_rgba(28,26,22,0.04)] transition hover:bg-[#faf8f4] disabled:opacity-60"
            >
              <GoogleIcon />
              <span>Open with Gmail</span>
            </button>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#ece8e0]" />
              <span className="text-xs text-[#8c877e]">or</span>
              <div className="h-px flex-1 bg-[#ece8e0]" />
            </div>

            <form onSubmit={sendOtp} className="space-y-4">
              <div>
                <label
                  htmlFor="aivora-login-email"
                  className="mb-1.5 block text-sm font-medium text-[#1c1a16]"
                >
                  Enter your Gmail / Email ID
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9a958c]">
                    <Mail className="h-4 w-4" />
                  </span>
                  <input
                    id="aivora-login-email"
                    ref={emailInputRef}
                    placeholder="Enter your Gmail address"
                    type="email"
                    autoComplete="email"
                    value={email}
                    disabled={loading}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-[#dcd7cd] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1c1a16] placeholder:text-[#9a958c] focus:border-[#23284a] focus:outline-none focus:ring-2 focus:ring-[#23284a]/15 disabled:opacity-60"
                  />
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 ring-1 ring-rose-100"
                >
                  {error}
                </p>
              )}
              {notice && (
                <p className="rounded-lg bg-[#faf8f4] px-3 py-2 text-xs text-[#4a463f] ring-1 ring-[#ece8e0]">
                  {notice}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#252b4d] to-[#181d38] py-3 text-sm font-semibold text-white shadow-[0_6px_16px_-6px_rgba(24,29,56,0.55)] transition hover:brightness-110 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending OTP…
                  </>
                ) : (
                  "Send OTP"
                )}
              </button>
            </form>
          </>
        ) : (
          <form onSubmit={verifyOtp} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="aivora-login-otp"
                className="mb-1.5 block text-sm font-medium text-[#1c1a16]"
              >
                6-digit OTP code
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9a958c]">
                  <KeyRound className="h-4 w-4" />
                </span>
                <input
                  id="aivora-login-otp"
                  placeholder="123456"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  autoFocus
                  value={otp}
                  disabled={loading}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/[^\d]/g, "").slice(0, 6))
                  }
                  className="w-full rounded-xl border border-[#dcd7cd] bg-white py-2.5 pl-10 pr-3.5 font-mono text-base tracking-[0.28em] text-[#1c1a16] placeholder:text-[#9a958c] focus:border-[#23284a] focus:outline-none focus:ring-2 focus:ring-[#23284a]/15 disabled:opacity-60"
                />
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 ring-1 ring-rose-100"
              >
                {error}
              </p>
            )}
            {notice && (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700 ring-1 ring-emerald-100">
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#252b4d] to-[#181d38] py-3 text-sm font-semibold text-white shadow-[0_6px_16px_-6px_rgba(24,29,56,0.55)] transition hover:brightness-110 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying…
                </>
              ) : (
                "Verify & Sign in"
              )}
            </button>

            <a
              href="https://mail.google.com"
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#dcd7cd] bg-white py-2.5 text-sm font-medium text-[#1c1a16] transition hover:bg-[#faf8f4]"
            >
              <GoogleIcon />
              <span>Open Gmail</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#8c877e]" />
            </a>

            <div className="flex items-center justify-between pt-1 text-xs text-[#6b665f]">
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setStep("email");
                  setOtp("");
                  setError("");
                  setNotice("");
                }}
                className="inline-flex items-center gap-1 font-medium hover:text-[#1c1a16]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Change email
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => void sendOtp()}
                className="font-medium hover:text-[#1c1a16] hover:underline"
              >
                Resend OTP
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-[#76716a]">
          By continuing, you agree to our{" "}
          <button
            type="button"
            onClick={() => setShowTerms(true)}
            className="underline underline-offset-2 hover:text-[#1c1a16]"
          >
            Terms of Service
          </button>
        </p>
      </div>

      {showTerms && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowTerms(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Terms of Service"
            className="card max-h-[85vh] w-full max-w-md overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#1c1a16]">
                Terms of Service
              </h2>
              <button
                type="button"
                onClick={() => setShowTerms(false)}
                aria-label="Close"
                className="grid h-8 w-8 place-items-center rounded-lg text-[#6b665f] hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm leading-relaxed text-[#6b665f]">
              By signing in to Aivora, you agree to use the tools responsibly and
              verify your email via one-time passcode. Login notifications are
              sent to the site administrator to keep accounts secure.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export { SignIn2 };
export default SignIn2;
