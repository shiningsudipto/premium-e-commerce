import type { Metadata } from "next";
import { PageHeader } from "@/src/admin/components/console-shell";
import { PlatformScreen } from "@/src/admin/features/platform/platform-screen";

export const metadata: Metadata = { title: "Subscription Plans" };

export default function SuperAdminPlansPage() {
  return (
    <>
      <PageHeader
        title="Subscription Plans"
        description="Configure plan pricing, product limits, and included features across the platform."
      />
      <PlatformScreen initialTab="plans" />
    </>
  );
}
