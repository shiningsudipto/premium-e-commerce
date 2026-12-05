import type { ReactNode } from "react";
import { SuperAdminShell } from "@/src/admin/features/platform/super-admin-shell";

export default function SuperAdminLayout({ children }: { children: ReactNode }) {
  return <SuperAdminShell>{children}</SuperAdminShell>;
}
