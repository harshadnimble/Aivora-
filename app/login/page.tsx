import type { Metadata } from "next";
import { SignIn2 } from "@/components/ui/clean-minimal-sign-in";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Sign in",
  description: `Sign in to ${SITE.name} to access your workspace, saved designs, and subscription.`,
  alternates: { canonical: "/login" },
};

export default function LoginPage() {
  return (
    <div className="animate-fade-up">
      <SignIn2 />
    </div>
  );
}
