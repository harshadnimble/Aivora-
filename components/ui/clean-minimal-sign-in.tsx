"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  LogOut,
  Mail,
} from "lucide-react";
import {
  AUTH_EVENT,
  getUserSession,
  setUserSession,
  type UserSession,
} from "@/lib/auth";

export interface SignIn2Props {
  onSuccess?: (session: UserSession) => void;
}

const SignIn2 = ({ onSuccess }: SignIn2Props = {}) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [session, setSession] = useState<UserSession | null>(null);

  useEffect(() => {
    const sync = () => setSession(getUserSession());
    sync();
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

  const completeSignIn = (
    userEmail: string,
    provider: UserSession["provider"] = "email",
  ) => {
    const nextSession: UserSession = {
      email: userEmail.trim(),
      provider,
      signedInAt: new Date().toISOString(),
    };
    setUserSession(nextSession);
    setSession(nextSession);
    setError("");
    setNotice("");
    onSuccess?.(nextSession);
  };

  const handleSignIn = (e?: React.FormEvent) => {
    e?.preventDefault();
    setNotice("");
    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }
    if (!validateEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    completeSignIn(email, "email");
  };

  const handleProviderSignIn = (
    provider: Exclude<UserSession["provider"], "email">,
  ) => {
    const label =
      provider === "google"
        ? "google-user@aivora.app"
        : provider === "facebook"
          ? "facebook-user@aivora.app"
          : "apple-user@aivora.app";
    completeSignIn(label, provider);
  };

  const handleSwitchAccount = () => {
    setUserSession(null);
    setSession(null);
    setEmail("");
    setPassword("");
    setError("");
    setNotice("");
  };

  if (session) {
    return (
      <div className="flex min-h-[calc(100vh-14rem)] w-full items-center justify-center py-6">
        <div className="flex w-full max-w-sm flex-col items-center rounded-3xl border border-blue-100 bg-gradient-to-b from-sky-50/50 to-white p-6 text-black shadow-xl sm:p-8">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-md">
            <CheckCircle2 className="h-7 w-7 text-emerald-600" />
          </div>
          <h2 className="mb-2 text-center text-2xl font-semibold">
            Signed in
          </h2>
          <p className="mb-6 text-center text-sm text-gray-500">
            Active account:{" "}
            <span className="font-medium text-gray-900">{session.email}</span>
          </p>

          <div className="flex w-full flex-col gap-2.5">
            <Link
              href="/"
              className="w-full rounded-xl bg-gradient-to-b from-gray-700 to-gray-900 py-2.5 text-center text-sm font-medium text-white shadow transition hover:brightness-105"
            >
              Go to workspace
            </Link>
            <button
              type="button"
              onClick={handleSwitchAccount}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              <LogOut className="h-4 w-4" />
              Sign in as another user
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-14rem)] w-full items-center justify-center py-6">
      <div className="flex w-full max-w-sm flex-col items-center rounded-3xl border border-blue-100 bg-gradient-to-b from-sky-50/50 to-white p-6 text-black shadow-xl sm:p-8">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-md">
          <LogIn className="h-7 w-7 text-black" />
        </div>
        <h2 className="mb-2 text-center text-2xl font-semibold">
          Sign in with email
        </h2>
        <p className="mb-6 text-center text-sm text-gray-500">
          Sign in to access your AI tools workspace, saved palettes, and
          subscriptions.
        </p>

        <form onSubmit={handleSignIn} className="w-full">
          <div className="mb-2 flex w-full flex-col gap-3">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                <Mail className="h-4 w-4" />
              </span>
              <input
                placeholder="Email"
                type="email"
                autoComplete="email"
                value={email}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-10 pr-3 text-sm text-black focus:outline-none focus:ring-2 focus:ring-blue-200"
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                <Lock className="h-4 w-4" />
              </span>
              <input
                placeholder="Password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-10 pr-10 text-sm text-black focus:outline-none focus:ring-2 focus:ring-blue-200"
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {error && (
              <div role="alert" className="text-left text-xs text-red-500">
                {error}
              </div>
            )}
            {notice && (
              <div className="text-left text-xs text-emerald-700">
                {notice}
              </div>
            )}

            <div className="flex w-full justify-end">
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setNotice(
                    email.trim() && validateEmail(email)
                      ? `Password reset instructions would be sent to ${email.trim()}.`
                      : "Enter your email above to request a password reset.",
                  );
                }}
                className="text-xs font-medium hover:underline"
              >
                Forgot password?
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="mb-4 mt-2 w-full cursor-pointer rounded-xl bg-gradient-to-b from-gray-700 to-gray-900 py-2.5 text-sm font-medium text-white shadow transition hover:brightness-105"
          >
            Get Started
          </button>
        </form>

        <div className="my-2 flex w-full items-center">
          <div className="flex-grow border-t border-dashed border-gray-200" />
          <span className="mx-2 text-xs text-gray-400">Or sign in with</span>
          <div className="flex-grow border-t border-dashed border-gray-200" />
        </div>

        <div className="mt-2 flex w-full justify-center gap-3">
          <button
            type="button"
            aria-label="Sign in with Google"
            onClick={() => handleProviderSignIn("google")}
            className="flex h-12 w-12 grow items-center justify-center rounded-xl border bg-white transition hover:bg-gray-100"
          >
            <img
              src="https://cdn.21st.dev/assets/mirror/38/38146bfd9eff6dbf0d74771f2e625c70d87d3770e0d080dbb6e50db1d5403f46.svg"
              alt="Google"
              className="h-6 w-6"
            />
          </button>
          <button
            type="button"
            aria-label="Sign in with Facebook"
            onClick={() => handleProviderSignIn("facebook")}
            className="flex h-12 w-12 grow items-center justify-center rounded-xl border bg-white transition hover:bg-gray-100"
          >
            <img
              src="https://cdn.21st.dev/assets/mirror/49/49c99a2bb048f4c4941540ccf601621071669cdd1f51e52312a412f23bb2d5fa.svg"
              alt="Facebook"
              className="h-6 w-6"
            />
          </button>
          <button
            type="button"
            aria-label="Sign in with Apple"
            onClick={() => handleProviderSignIn("apple")}
            className="flex h-12 w-12 grow items-center justify-center rounded-xl border bg-white transition hover:bg-gray-100"
          >
            <img
              src="https://cdn.21st.dev/assets/mirror/c2/c221b3f2143cf5d8d85a3b68da84dbae21b18db4164e63ca8c07c6ffdbb922c4.svg"
              alt="Apple"
              className="h-6 w-6"
            />
          </button>
        </div>
      </div>
    </div>
  );
};

export { SignIn2 };
export default SignIn2;
