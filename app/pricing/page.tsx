import type { Metadata } from "next";
import Pricing from "@/components/ui/pricing-7";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Pricing",
  description: `Simple subscription plans for ${SITE.name}. Choose Starter, Growth, or Scale and start with a free trial.`,
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return (
    <div className="animate-fade-up py-4 sm:py-8">
      <Pricing />
    </div>
  );
}
