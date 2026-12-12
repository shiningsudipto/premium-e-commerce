"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode } from "react";
import {
  LayersIcon,
  LayoutDashboardIcon,
  LightbulbIcon,
  LogOutIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { can } from "../../lib/permissions";
import { usePostV1AdminSessionLogoutMutation } from "../../store/api.generated";
import { useMe } from "../../components/can";

const SUPER_ADMIN_NAV = [
  { href: "/super-admin", label: "Overview", icon: LayoutDashboardIcon },
  { href: "/super-admin/subscribers", label: "Merchants", icon: UsersIcon },
  { href: "/super-admin/plans", label: "Subscription Plans", icon: LayersIcon },
  { href: "/super-admin/feature-requests", label: "Feature Requests", icon: LightbulbIcon },
];

export function SuperAdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const me = useMe();
  const [logout, { isLoading: signingOut }] = usePostV1AdminSessionLogoutMutation();

  const handleLogout = async () => {
    try {
      await logout({}).unwrap();
    } finally {
      router.replace("/super-admin/login");
    }
  };

  const allowed = me.data ? can(me.data.permissions, "platform.manage") : false;

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground">
        <div className="flex h-14 items-center gap-2.5 border-b px-4">
          <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <ShieldCheckIcon className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">Super Admin</div>
            <div className="truncate text-[11px] text-muted-foreground">Platform Control</div>
          </div>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto p-3 text-xs">
          <div className="space-y-1">
            <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Platform
            </div>
            {SUPER_ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 font-medium transition-colors ${
                    active
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                  }`}
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="border-t p-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full justify-start gap-2 text-xs"
            disabled={signingOut}
            onClick={() => void handleLogout()}
          >
            <LogOutIcon className="size-3.5" />
            <span>Sign out</span>
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b bg-background px-4 sm:px-6">
          <div className="flex items-center gap-3 md:hidden">
            <ShieldCheckIcon className="size-4 text-primary" />
            <span className="text-sm font-semibold">Super Admin</span>
          </div>
          <div className="hidden md:flex items-center gap-2 text-xs text-muted-foreground">
            <span>Platform Management</span>
          </div>
          <div className="flex items-center gap-3 text-xs">
            {me.data ? (
              <span className="text-muted-foreground">
                {me.data.name} ({me.data.email})
              </span>
            ) : (
              <Skeleton className="h-4 w-32" />
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {me.isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : !allowed ? (
            <Card className="max-w-md mx-auto mt-10">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldAlertIcon className="size-4 text-destructive" />
                  <span>Super Admin Access Required</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  Your account does not have the <code>platform.manage</code> permission.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={signingOut}
                  onClick={() => void handleLogout()}
                >
                  Sign in as Super Admin
                </Button>
              </CardContent>
            </Card>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
