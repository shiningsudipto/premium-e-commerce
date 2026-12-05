import type { Metadata } from "next";
import { PageHeader } from "@/src/admin/components/console-shell";
import { PlatformScreen } from "@/src/admin/features/platform/platform-screen";

export const metadata: Metadata = { title: "Merchants" };

export default function SuperAdminSubscribersPage() {
  return (
    <>
      <PageHeader
        title="Merchants"
        description="Manage merchant stores, subscription plans, product & blog limits, and owner credentials."
      />
      <PlatformScreen initialTab="subscribers" />
    </>
  );
}
