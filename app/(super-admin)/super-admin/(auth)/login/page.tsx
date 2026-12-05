import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/src/admin/features/auth/login-form";

export const metadata: Metadata = { title: "Super Admin Sign in" };

export default function SuperAdminLoginPage() {
  return (
    <Suspense>
      <LoginForm
        title="Super Admin Sign in"
        subtitle="Sign in with your Super Admin account."
        defaultNext="/super-admin"
      />
    </Suspense>
  );
}
