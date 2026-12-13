"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  Menu,
  X,
  Sparkles,
  ArrowUpRight,
  Gamepad2,
  CreditCard,
  LogIn,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { CATEGORIES } from "@/lib/tools";
import { categoryIcon } from "@/lib/icons";
import {
  AUTH_EVENT,
  getUserSession,
  syncServerSession,
  type UserSession,
} from "@/lib/auth";
import SearchBox from "@/components/SearchBox";
import ApiKeyManager from "@/components/ApiKeyManager";

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--ink)] text-[#fdfcfa] shadow-sm">
        <Sparkles className="h-[18px] w-[18px]" strokeWidth={1.75} />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-[19px] font-semibold tracking-tight">
          Aivora
        </span>
        <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--faint)]">
          by codepalette
        </span>
      </span>
    </Link>
  );
}

function NavLinks({
  onNavigate,
  userSession,
}: {
  onNavigate?: () => void;
  userSession: UserSession | null;
}) {
  const pathname = usePathname();
  const homeActive = pathname === "/";
  const pricingActive = pathname === "/pricing";
  const accountActive = pathname === "/account" || pathname === "/login";
  const adminActive = pathname === "/admin";

  return (
    <nav className="flex flex-col gap-0.5">
      <Link
        href="/"
        onClick={onNavigate}
        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
          homeActive
            ? "bg-[var(--ink)] text-[#fdfcfa]"
            : "text-[var(--muted)] hover:bg-black/[0.04] hover:text-[var(--ink)]"
        }`}
      >
        <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={1.75} />
        All tools
      </Link>

      <Link
        href="/pricing"
        onClick={onNavigate}
        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
          pricingActive
            ? "bg-[var(--ink)] text-[#fdfcfa]"
            : "text-[var(--muted)] hover:bg-black/[0.04] hover:text-[var(--ink)]"
        }`}
      >
        <CreditCard className="h-[18px] w-[18px]" strokeWidth={1.75} />
        Pricing
      </Link>

      <Link
        href={userSession ? "/account" : "/login"}
        onClick={onNavigate}
        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
          accountActive
            ? "bg-[var(--ink)] text-[#fdfcfa]"
            : "text-[var(--muted)] hover:bg-black/[0.04] hover:text-[var(--ink)]"
        }`}
      >
        {userSession ? (
          <UserCheck className="h-[18px] w-[18px]" strokeWidth={1.75} />
        ) : (
          <LogIn className="h-[18px] w-[18px]" strokeWidth={1.75} />
        )}
        {userSession ? "Account" : "Sign in"}
      </Link>

      {userSession?.role === "admin" && (
        <Link
          href="/admin"
          onClick={onNavigate}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            adminActive
              ? "bg-[var(--ink)] text-[#fdfcfa]"
              : "text-[var(--muted)] hover:bg-black/[0.04] hover:text-[var(--ink)]"
          }`}
        >
          <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={1.75} />
          Admin Dashboard
        </Link>
      )}

      <a
        href="https://destroy.spritefusion.com/"
        target="_blank"
        rel="noreferrer"
        onClick={(event) => {
          event.preventDefault();
          const gameUrl = new URL("https://destroy.spritefusion.com/");
          gameUrl.searchParams.set("from", "badge");
          gameUrl.searchParams.set("url", window.location.origin);
          window.open(gameUrl.toString(), "_blank", "noopener,noreferrer");
        }}
        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:bg-black/[0.04] hover:text-[var(--ink)]"
      >
        <Gamepad2 className="h-[18px] w-[18px]" strokeWidth={1.75} />
        Take a break
      </a>

      <p className="eyebrow mt-5 mb-1.5 px-3">Categories</p>

      {CATEGORIES.map((cat) => {
        const Icon = categoryIcon(cat.id);
        const active = pathname === `/category/${cat.id}`;
        return (
          <Link
            key={cat.id}
            href={`/category/${cat.id}`}
            onClick={onNavigate}
            className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
              active
                ? "bg-black/[0.05] font-medium text-[var(--ink)]"
                : "text-[var(--muted)] hover:bg-black/[0.04] hover:text-[var(--ink)]"
            }`}
          >
            <span
              className={`grid h-7 w-7 place-items-center rounded-lg ${cat.soft} ${cat.accent} ring-1 ${cat.ring}`}
            >
              <Icon className="h-[15px] w-[15px]" strokeWidth={2} />
            </span>
            {cat.name}
          </Link>
        );
      })}
    </nav>
  );
}

export default function Shell({
  children,
  showApiKeyButton = false,
  providerLabel = "Local AI · Ollama",
}: {
  children: React.ReactNode;
  showApiKeyButton?: boolean;
  providerLabel?: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [userSession, setUserSessionState] = useState<UserSession | null>(null);

  useEffect(() => {
    const sync = () => setUserSessionState(getUserSession());
    sync();
    void syncServerSession();
    window.addEventListener(AUTH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AUTH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (pathname === "/login") {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-[1220px] items-center justify-center px-4 py-8">
        {children}
      </main>
    );
  }

  return (
    <div className="flex min-h-screen">
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 flex-col border-r border-[var(--border)] bg-white/70 px-4 py-5 backdrop-blur-sm lg:flex">
        <div className="px-2">
          <Brand />
        </div>
        <div className="mt-7 flex-1 overflow-y-auto pr-1">
          <NavLinks userSession={userSession} />
        </div>
        {showApiKeyButton ? (
          <a
            href="https://console.groq.com/keys"
            target="_blank"
            rel="noreferrer"
            className="card mt-4 flex items-center justify-between gap-2 px-3.5 py-3 text-sm"
          >
            <span>
              <span className="block font-medium text-[var(--ink)]">
                Free to run
              </span>
              <span className="text-xs text-[var(--muted)]">
                Powered by Groq
              </span>
            </span>
            <ArrowUpRight className="h-4 w-4 text-[var(--faint)]" />
          </a>
        ) : (
          <div className="card mt-4 flex items-center justify-between gap-2 px-3.5 py-3 text-sm">
            <span>
              <span className="block font-medium text-[var(--ink)]">
                Free &amp; unlimited
              </span>
              <span className="text-xs text-[var(--muted)]">
                {providerLabel}
              </span>
            </span>
            <Sparkles className="h-4 w-4 text-[var(--accent)]" />
          </div>
        )}
      </aside>

      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[var(--ink)]/30 backdrop-blur-sm animate-fade-in"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute left-0 top-0 flex h-full w-[min(280px,85vw)] flex-col overflow-hidden border-r border-[var(--border)] bg-[var(--paper)] px-4 py-5 animate-fade-in">
            <div className="flex items-center justify-between px-2">
              <Brand />
              <button
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="grid h-9 w-9 place-items-center rounded-lg text-[var(--muted)] hover:bg-black/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-6 flex-1 overflow-y-auto pr-1">
              <NavLinks
                userSession={userSession}
                onNavigate={() => setOpen(false)}
              />
            </div>
          </aside>
        </div>
      )}

      {/* main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2.5 border-b border-[var(--border)] bg-[var(--paper)]/85 px-3 backdrop-blur-md sm:gap-3 sm:px-6">
          <button
            onClick={() => setOpen(true)}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[var(--muted)] hover:bg-black/5 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 lg:hidden">
            <Brand />
          </div>

          <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-2 sm:gap-3">
            <div className="hidden max-w-md flex-1 sm:block">
              <SearchBox />
            </div>
            <Link
              href={userSession ? "/account" : "/login"}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-black/[0.03] sm:px-3.5 sm:py-2 sm:text-sm"
              title={
                userSession
                  ? `Signed in as ${userSession.email}`
                  : "Sign in"
              }
            >
              {userSession ? (
                <>
                  <UserCheck className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
                  <span className="hidden max-w-[110px] truncate sm:inline">
                    {userSession.email.split("@")[0]}
                  </span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4 text-[var(--muted)]" strokeWidth={1.75} />
                  <span>Sign in</span>
                </>
              )}
            </Link>
            <Link
              href="/pricing"
              className="btn-ink inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold sm:px-3.5 sm:py-2 sm:text-sm"
            >
              <CreditCard className="h-4 w-4" strokeWidth={1.75} />
              <span>Subscribe</span>
            </Link>
            {showApiKeyButton && <ApiKeyManager />}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
          {/* mobile search */}
          <div className="mb-6 sm:hidden">
            <SearchBox />
          </div>
          {children}
        </main>

        <footer className="border-t border-[var(--border)] px-6 py-7 text-center text-sm text-[var(--faint)]">
          Aivora <span className="text-[var(--muted)]">by codepalette</span> ·{" "}
          {new Date().getFullYear()}
        </footer>
      </div>
    </div>
  );
}
