import type { Metadata } from "next";
import { PricingView } from "@/src/features/platform/pricing-view";

export const metadata: Metadata = {
  title: "Pricing Plans",
  description: "Simple, transparent pricing for growing brands. Every plan includes a 14-day free trial with turnkey automated hosting.",
};

export default function PricingPage() {
  return (
    <div className="pt-container py-12 md:py-16">
      <PricingView />
    </div>
  );
}
