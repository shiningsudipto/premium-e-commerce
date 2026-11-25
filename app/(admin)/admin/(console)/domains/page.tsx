import type { Metadata } from "next";
import { PageHeader } from "@/src/admin/components/console-shell";
import { DomainsScreen } from "@/src/admin/features/domains/domains-screen";

export const metadata: Metadata = { title: "Domains" };

export default function DomainsPage() {
  return (
    <>
      <PageHeader
        title="Domains"
        description="Connect your custom domain or manage the free platform web address for your store."
      />
      <DomainsScreen />
    </>
  );
}
