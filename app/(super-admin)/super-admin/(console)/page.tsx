import type { Metadata } from "next";
import { PageHeader } from "@/src/admin/components/console-shell";
import { PlatformScreen } from "@/src/admin/features/platform/platform-screen";

export const metadata: Metadata = { title: "Overview" };

export default function SuperAdminOverviewPage() {
  return (
    <>
      <PageHeader
        title="Super Admin"
        description="Manage subscription plans, merchant stores, product & blog limits, and owner credentials."
      />
      <PlatformScreen initialTab="subscribers" />
    </>
  );
}
