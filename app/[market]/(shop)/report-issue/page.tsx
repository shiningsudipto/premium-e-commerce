import type { Metadata } from "next";
import { Suspense } from "react";
import { Breadcrumbs } from "@/src/components/storefront/breadcrumbs";
import { ReportIssueForm } from "@/src/features/support/report-issue-form";
import { currentMarket } from "@/src/lib/current-market";
import { href } from "@/src/lib/links";

export const metadata: Metadata = {
  title: "Report an Issue",
  description: "Let our store team know about an order, payment, or storefront issue.",
};

export default function ReportIssuePage() {
  return (
    <Suspense>
      <ReportIssueContent />
    </Suspense>
  );
}

async function ReportIssueContent() {
  const market = await currentMarket();
  return (
    <div className="pt-container py-10 lg:py-14">
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="space-y-2">
          <Breadcrumbs items={[{ label: "Home", href: href(market) }, { label: "Report an Issue" }]} />
          <h1 className="h2">Report an Issue</h1>
          <p className="text-sm text-[#6B625C]">
            Experiencing a problem with an order, payment, or the website? Submit the details below and our support team will look into it.
          </p>
        </header>
        <ReportIssueForm market={market} />
      </div>
    </div>
  );
}
