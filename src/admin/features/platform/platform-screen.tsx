"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ExternalLinkIcon,
  KeyRoundIcon,
  LayersIcon,
  MinusIcon,
  PlusIcon,
  RefreshCwIcon,
  SaveIcon,
  SearchIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { API_URL } from "../../store/base-api";

type Overview = {
  subscribers: { total: number; active: number; suspended: number; provisioning: number; byPlan: Record<string, number> };
  catalog: {
    totalProducts: number;
    activeProducts: number;
    draftProducts: number;
    totalCategories: number;
    totalCollections: number;
  };
  content: { totalBlogPosts: number; publishedBlogPosts: number; totalPages: number };
  commerce: { totalOrders: number; totalCustomers: number };
};

type Tenant = {
  id: string;
  slug: string;
  name: string;
  ownerEmail: string;
  plan: string;
  subdomain: string;
  customDomain: string | null;
  status: "PROVISIONING" | "ACTIVE" | "SUSPENDED";
  maxProducts: number | null;
  maxBlogs: number | null;
  effectiveMaxProducts: number;
  effectiveMaxBlogs: number;
  createdAt: string;
  updatedAt: string;
};

type Plan = {
  id: string;
  name: string;
  tagline: string;
  priceBdt: number;
  priceUsd: number;
  period: string;
  popular: boolean;
  maxProducts: number;
  maxBlogs: number;
  features: string[];
};

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(err.message || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export function PlatformScreen({ initialTab = "subscribers" }: { initialTab?: "subscribers" | "plans" } = {}) {
  const [tab, setTab] = useState<"subscribers" | "plans">(initialTab);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | Tenant["status"]>("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [planDrafts, setPlanDrafts] = useState<Record<string, Plan & { featuresText: string }>>({});
  const [quotaDrafts, setQuotaDrafts] = useState<Record<string, { maxProducts: string; maxBlogs: string }>>({});
  const [editingMerchant, setEditingMerchant] = useState<{
    id: string;
    name: string;
    plan: string;
    status: Tenant["status"];
    customDomain: string;
    ownerEmail: string;
    ownerPassword: string;
    maxProducts: string;
    maxBlogs: string;
  } | null>(null);
  const [newMerchant, setNewMerchant] = useState<{
    name: string;
    slug: string;
    plan: string;
    ownerEmail: string;
    ownerPassword: string;
  } | null>(null);
  const [deletingMerchant, setDeletingMerchant] = useState<{
    tenant: Tenant;
    confirmEmail: string;
  } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, st, pl] = await Promise.all([
        apiJson<Overview>("/v1/platform/overview"),
        apiJson<Tenant[]>("/v1/platform/stores"),
        apiJson<Plan[]>("/v1/platform/plans"),
      ]);
      setOverview(ov);
      setTenants(st);
      setPlans(pl);
      const qDrafts: Record<string, { maxProducts: string; maxBlogs: string }> = {};
      for (const t of st) {
        qDrafts[t.id] = {
          maxProducts: t.maxProducts === null ? "" : String(t.maxProducts),
          maxBlogs: t.maxBlogs === null ? "" : String(t.maxBlogs),
        };
      }
      setQuotaDrafts(qDrafts);
      const drafts: Record<string, Plan & { featuresText: string }> = {};
      for (const p of pl) drafts[p.id] = { ...p, featuresText: p.features.join("\n") };
      setPlanDrafts(drafts);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load Super Admin data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const updateTenant = async (
    id: string,
    patch: {
      name?: string;
      plan?: string;
      status?: Tenant["status"];
      customDomain?: string | null;
      maxProducts?: number | null;
      maxBlogs?: number | null;
      ownerEmail?: string;
      ownerPassword?: string;
    },
  ) => {
    setBusyId(id);
    try {
      const updated = await apiJson<Tenant>(`/v1/platform/stores/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setTenants((prev) => prev.map((t) => (t.id === id ? updated : t)));
      setQuotaDrafts((prev) => ({
        ...prev,
        [id]: {
          maxProducts: updated.maxProducts === null ? "" : String(updated.maxProducts),
          maxBlogs: updated.maxBlogs === null ? "" : String(updated.maxBlogs),
        },
      }));
      toast.success("Merchant updated");
      const ov = await apiJson<Overview>("/v1/platform/overview").catch(() => null);
      if (ov) setOverview(ov);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update merchant");
      throw err;
    } finally {
      setBusyId(null);
    }
  };

  const stepQuota = (t: Tenant, key: "maxProducts" | "maxBlogs", delta: number) => {
    const qd = quotaDrafts[t.id] ?? { maxProducts: "", maxBlogs: "" };
    const currentRaw = qd[key].trim();
    const fallback = key === "maxProducts" ? t.effectiveMaxProducts : t.effectiveMaxBlogs;
    const base = currentRaw ? Number(currentRaw) : fallback < 0 ? 0 : fallback;
    const next = Math.max(-1, (Number.isFinite(base) ? base : 0) + delta);
    setQuotaDrafts((prev) => ({ ...prev, [t.id]: { ...qd, [key]: String(next) } }));
  };

  const saveMerchantModal = async () => {
    if (!editingMerchant) return;
    const parseLimit = (raw: string): number | null => {
      const trimmed = raw.trim();
      if (!trimmed) return null;
      const n = Number(trimmed);
      if (!Number.isInteger(n) || n < -1) {
        throw new Error("Limits must be a whole number >= 0, -1 for unlimited, or empty for plan default.");
      }
      return n;
    };
    try {
      const maxProducts = parseLimit(editingMerchant.maxProducts);
      const maxBlogs = parseLimit(editingMerchant.maxBlogs);
      if (editingMerchant.ownerPassword.trim() && editingMerchant.ownerPassword.trim().length < 8) {
        toast.error("Password must be at least 8 characters");
        return;
      }
      await updateTenant(editingMerchant.id, {
        name: editingMerchant.name,
        plan: editingMerchant.plan,
        status: editingMerchant.status,
        customDomain: editingMerchant.customDomain.trim() || null,
        ownerEmail: editingMerchant.ownerEmail,
        ...(editingMerchant.ownerPassword.trim() ? { ownerPassword: editingMerchant.ownerPassword.trim() } : {}),
        maxProducts,
        maxBlogs,
      });
      setEditingMerchant(null);
    } catch (err) {
      if (err instanceof Error && !err.message.includes("Request failed")) {
        toast.error(err.message);
      }
    }
  };

  const createMerchantModal = async () => {
    if (!newMerchant) return;
    if (!newMerchant.slug.trim() || !newMerchant.ownerEmail.trim() || newMerchant.ownerPassword.trim().length < 8) {
      toast.error("Store slug, owner email, and password (min 8 chars) are required");
      return;
    }
    setBusyId("create");
    try {
      await apiJson("/v1/platform/provision", {
        method: "POST",
        body: JSON.stringify({
          slug: newMerchant.slug.trim().toLowerCase(),
          name: newMerchant.name.trim() || undefined,
          plan: newMerchant.plan,
          ownerEmail: newMerchant.ownerEmail.trim(),
          ownerPassword: newMerchant.ownerPassword.trim(),
        }),
      });
      toast.success("Merchant store created");
      setNewMerchant(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create merchant");
    } finally {
      setBusyId(null);
    }
  };

  const saveTenantQuotas = async (t: Tenant) => {
    const qd = quotaDrafts[t.id];
    if (!qd) return;
    const parseLimit = (raw: string): number | null => {
      const trimmed = raw.trim();
      if (!trimmed) return null;
      const n = Number(trimmed);
      if (!Number.isInteger(n) || n < -1) throw new Error("Limits must be a whole number >= 0, -1 for unlimited, or empty for plan default.");
      return n;
    };
    try {
      const maxProducts = parseLimit(qd.maxProducts);
      const maxBlogs = parseLimit(qd.maxBlogs);
      await updateTenant(t.id, { maxProducts, maxBlogs });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid limit value");
    }
  };

  const confirmDeleteMerchant = async () => {
    if (!deletingMerchant) return;
    const { tenant, confirmEmail } = deletingMerchant;
    if (confirmEmail.trim().toLowerCase() !== tenant.ownerEmail.trim().toLowerCase()) return;
    setBusyId(tenant.id);
    try {
      await apiJson(`/v1/platform/stores/${tenant.id}`, { method: "DELETE" });
      setTenants((prev) => prev.filter((row) => row.id !== tenant.id));
      toast.success(`Deleted ${tenant.slug}`);
      setDeletingMerchant(null);
      const ov = await apiJson<Overview>("/v1/platform/overview").catch(() => null);
      if (ov) setOverview(ov);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete merchant");
    } finally {
      setBusyId(null);
    }
  };

  const savePlan = async (id: string) => {
    const d = planDrafts[id];
    if (!d) return;
    setBusyId(`plan:${id}`);
    try {
      const features = d.featuresText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      const updated = await apiJson<Plan>(`/v1/platform/plans/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: d.name,
          tagline: d.tagline,
          priceBdt: Number(d.priceBdt),
          priceUsd: Number(d.priceUsd),
          popular: d.popular,
          maxProducts: Number(d.maxProducts),
          maxBlogs: Number(d.maxBlogs),
          features,
        }),
      });
      setPlans((prev) =>
        prev.map((p) => (p.id === id ? updated : updated.popular ? { ...p, popular: false } : p)),
      );
      toast.success(`Saved "${updated.name}" plan`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save plan");
    } finally {
      setBusyId(null);
    }
  };

  const filteredTenants = tenants.filter((t) => {
    if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      t.slug.toLowerCase().includes(q) ||
      t.ownerEmail.toLowerCase().includes(q) ||
      t.subdomain.toLowerCase().includes(q)
    );
  });

  const customQuotaCount = tenants.filter((t) => t.maxProducts !== null || t.maxBlogs !== null).length;

  return (
    <div className="space-y-6">
      {/* Overview KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Total Merchants</span>
              <ShieldCheckIcon className="h-4 w-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {loading ? <Skeleton className="h-7 w-16" /> : (overview?.subscribers.total ?? tenants.length)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {overview
              ? `${overview.subscribers.active} active · ${overview.subscribers.suspended} suspended`
              : "Provisioned merchant stores"}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Subscription Plans</span>
              <LayersIcon className="h-4 w-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {loading ? <Skeleton className="h-7 w-16" /> : plans.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {plans.map((p) => `${p.name}: ${overview?.subscribers.byPlan[p.id] ?? 0}`).join(" · ") || "Plans"}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Custom Store Limits</span>
              <SlidersHorizontalIcon className="h-4 w-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {loading ? <Skeleton className="h-7 w-16" /> : customQuotaCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Merchants with custom product or blog quotas
          </CardContent>
        </Card>
      </div>

      {/* Tabs + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border bg-muted p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setTab("subscribers")}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              tab === "subscribers" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Merchants ({tenants.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("plans")}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              tab === "plans" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Subscription Plans ({plans.length})
          </button>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={() => void loadAll()} disabled={loading}>
          <RefreshCwIcon className="h-3.5 w-3.5 mr-1.5" />
          Refresh
        </Button>
      </div>

      {/* Subscribers Tab */}
      {tab === "subscribers" && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">Store Merchants</CardTitle>
                <CardDescription className="text-xs">
                  Manage merchant plans, product &amp; blog limits, account status, and owner email/password.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as "ALL" | Tenant["status"])}
                  className="h-8 rounded-md border bg-background px-2 text-xs"
                >
                  <option value="ALL">All statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="SUSPENDED">Suspended</option>
                </select>
                <div className="relative w-full sm:w-56">
                  <SearchIcon className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search store, slug, email..."
                    className="pl-8 h-8 text-xs"
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() =>
                    setNewMerchant({
                      name: "",
                      slug: "",
                      plan: plans[1]?.id ?? plans[0]?.id ?? "growth",
                      ownerEmail: "",
                      ownerPassword: "",
                    })
                  }
                >
                  <PlusIcon className="h-3.5 w-3.5 mr-1" />
                  New Merchant
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : filteredTenants.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">No matching merchants found.</p>
            ) : (
              <div className="overflow-x-auto rounded-md border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 border-b">
                    <tr>
                      <th className="p-3 font-semibold">Store</th>
                      <th className="p-3 font-semibold">Owner Email</th>
                      <th className="p-3 font-semibold">Plan</th>
                      <th className="p-3 font-semibold">Max Products</th>
                      <th className="p-3 font-semibold">Max Blogs</th>
                      <th className="p-3 font-semibold">Status</th>
                      <th className="p-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filteredTenants.map((t) => {
                      const busy = busyId === t.id;
                      const qd = quotaDrafts[t.id] ?? { maxProducts: "", maxBlogs: "" };
                      const setQ = (k: "maxProducts" | "maxBlogs", v: string) =>
                        setQuotaDrafts((prev) => ({ ...prev, [t.id]: { ...qd, [k]: v } }));
                      return (
                        <tr key={t.id} className="hover:bg-muted/30">
                          <td className="p-3">
                            <div className="font-semibold text-foreground">{t.name}</div>
                            <a
                              href={`https://${t.customDomain || t.subdomain}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                            >
                              <span>{t.customDomain || t.subdomain}</span>
                              <ExternalLinkIcon className="h-3 w-3" />
                            </a>
                          </td>
                          <td className="p-3 text-muted-foreground">{t.ownerEmail}</td>
                          <td className="p-3">
                            <select
                              aria-label={`Plan for ${t.name}`}
                              value={t.plan}
                              disabled={busy}
                              onChange={(e) => void updateTenant(t.id, { plan: e.target.value })}
                              className="h-8 rounded-md border bg-background px-2 text-xs"
                            >
                              {plans.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                type="button"
                                size="icon-xs"
                                variant="outline"
                                disabled={busy}
                                aria-label={`Decrease max products for ${t.name}`}
                                onClick={() => stepQuota(t, "maxProducts", -5)}
                              >
                                <MinusIcon className="h-3 w-3" />
                              </Button>
                              <Input
                                type="number"
                                min={-1}
                                value={qd.maxProducts}
                                disabled={busy}
                                onChange={(e) => setQ("maxProducts", e.target.value)}
                                placeholder={t.effectiveMaxProducts < 0 ? "∞" : `${t.effectiveMaxProducts}`}
                                title="Blank = plan default, -1 = unlimited"
                                className="h-8 w-20 text-xs text-center"
                              />
                              <Button
                                type="button"
                                size="icon-xs"
                                variant="outline"
                                disabled={busy}
                                aria-label={`Increase max products for ${t.name}`}
                                onClick={() => stepQuota(t, "maxProducts", 5)}
                              >
                                <PlusIcon className="h-3 w-3" />
                              </Button>
                            </div>
                          </td>
                          <td className="p-3">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                type="button"
                                size="icon-xs"
                                variant="outline"
                                disabled={busy}
                                aria-label={`Decrease max blogs for ${t.name}`}
                                onClick={() => stepQuota(t, "maxBlogs", -5)}
                              >
                                <MinusIcon className="h-3 w-3" />
                              </Button>
                              <Input
                                type="number"
                                min={-1}
                                value={qd.maxBlogs}
                                disabled={busy}
                                onChange={(e) => setQ("maxBlogs", e.target.value)}
                                placeholder={t.effectiveMaxBlogs < 0 ? "∞" : `${t.effectiveMaxBlogs}`}
                                title="Blank = plan default, -1 = unlimited"
                                className="h-8 w-20 text-xs text-center"
                              />
                              <Button
                                type="button"
                                size="icon-xs"
                                variant="outline"
                                disabled={busy}
                                aria-label={`Increase max blogs for ${t.name}`}
                                onClick={() => stepQuota(t, "maxBlogs", 5)}
                              >
                                <PlusIcon className="h-3 w-3" />
                              </Button>
                            </div>
                          </td>
                          <td className="p-3">
                            <Badge
                              variant={t.status === "ACTIVE" ? "default" : "outline"}
                              className={
                                t.status === "SUSPENDED" ? "border-destructive/40 text-destructive" : undefined
                              }
                            >
                              {t.status}
                            </Badge>
                          </td>
                          <td className="p-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                type="button"
                                size="xs"
                                variant="secondary"
                                disabled={busy}
                                onClick={() => void saveTenantQuotas(t)}
                              >
                                Save limits
                              </Button>
                              <Button
                                type="button"
                                size="xs"
                                variant="outline"
                                disabled={busy}
                                onClick={() =>
                                  setEditingMerchant({
                                    id: t.id,
                                    name: t.name,
                                    plan: t.plan,
                                    status: t.status,
                                    customDomain: t.customDomain ?? "",
                                    ownerEmail: t.ownerEmail,
                                    ownerPassword: "",
                                    maxProducts: t.maxProducts === null ? "" : String(t.maxProducts),
                                    maxBlogs: t.maxBlogs === null ? "" : String(t.maxBlogs),
                                  })
                                }
                              >
                                <KeyRoundIcon className="h-3 w-3 mr-1" />
                                Edit
                              </Button>
                              <Button
                                type="button"
                                size="xs"
                                variant="outline"
                                disabled={busy}
                                onClick={() =>
                                  void updateTenant(t.id, {
                                    status: t.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                                  })
                                }
                              >
                                {t.status === "ACTIVE" ? "Suspend" : "Activate"}
                              </Button>
                              <Button
                                type="button"
                                size="icon-xs"
                                variant="ghost"
                                disabled={busy}
                                aria-label={`Delete ${t.name}`}
                                className="text-destructive hover:text-destructive"
                                onClick={() => setDeletingMerchant({ tenant: t, confirmEmail: "" })}
                              >
                                <Trash2Icon className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Plans Tab */}
      {tab === "plans" && (
        <div className="grid gap-4 lg:grid-cols-3">
          {plans.map((p) => {
            const d = planDrafts[p.id];
            if (!d) return null;
            const busy = busyId === `plan:${p.id}`;
            const setField = <K extends keyof (Plan & { featuresText: string })>(
              key: K,
              val: (Plan & { featuresText: string })[K],
            ) => setPlanDrafts((prev) => ({ ...prev, [p.id]: { ...prev[p.id]!, [key]: val } }));

            return (
              <Card key={p.id} className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <LayersIcon className="h-4 w-4 text-primary" />
                      <span>{d.name}</span>
                    </CardTitle>
                    <Badge variant="outline" className="text-[10px] uppercase">
                      {p.id}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs">
                    Merchants on plan: {overview?.subscribers.byPlan[p.id] ?? 0}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-medium">Plan Name</label>
                    <Input value={d.name} onChange={(e) => setField("name", e.target.value)} className="h-8 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <label className="font-medium">Tagline</label>
                    <Input
                      value={d.tagline}
                      onChange={(e) => setField("tagline", e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="font-medium">BDT / mo</label>
                      <Input
                        type="number"
                        value={d.priceBdt}
                        onChange={(e) => setField("priceBdt", Number(e.target.value))}
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-medium">USD / mo</label>
                      <Input
                        type="number"
                        value={d.priceUsd}
                        onChange={(e) => setField("priceUsd", Number(e.target.value))}
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-medium">Max Products</label>
                      <Input
                        type="number"
                        min={-1}
                        value={d.maxProducts}
                        onChange={(e) => setField("maxProducts", Number(e.target.value))}
                        className="h-8 text-xs"
                        title="-1 for unlimited"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-medium">Max Blogs</label>
                      <Input
                        type="number"
                        min={-1}
                        value={d.maxBlogs}
                        onChange={(e) => setField("maxBlogs", Number(e.target.value))}
                        className="h-8 text-xs"
                        title="-1 for unlimited"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={d.popular}
                      onChange={(e) => setField("popular", e.target.checked)}
                    />
                    <span>Mark as Most Popular</span>
                  </label>
                  <div className="space-y-1">
                    <label className="font-medium">Features (one per line)</label>
                    <textarea
                      rows={5}
                      value={d.featuresText}
                      onChange={(e) => setField("featuresText", e.target.value)}
                      className="w-full rounded-md border bg-background p-2 text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    className="w-full gap-1.5"
                    disabled={busy}
                    onClick={() => void savePlan(p.id)}
                  >
                    <SaveIcon className="h-3.5 w-3.5" />
                    <span>{busy ? "Saving..." : "Save Plan"}</span>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Edit Merchant Modal (Plan, Limits, Email & Password) */}
      <Dialog open={!!editingMerchant} onOpenChange={(open) => !open && setEditingMerchant(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Edit Merchant</DialogTitle>
            <DialogDescription className="text-xs">
              Update plan, product/blog limits, status, and owner login credentials.
            </DialogDescription>
          </DialogHeader>
          {editingMerchant && (
            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-medium">Store Name</label>
                <Input
                  value={editingMerchant.name}
                  onChange={(e) => setEditingMerchant({ ...editingMerchant, name: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="font-medium">Plan</label>
                  <select
                    value={editingMerchant.plan}
                    onChange={(e) => setEditingMerchant({ ...editingMerchant, plan: e.target.value })}
                    className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-medium">Status</label>
                  <select
                    value={editingMerchant.status}
                    onChange={(e) =>
                      setEditingMerchant({ ...editingMerchant, status: e.target.value as Tenant["status"] })
                    }
                    className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="font-medium">Max Products</label>
                  <Input
                    type="number"
                    min={-1}
                    value={editingMerchant.maxProducts}
                    onChange={(e) => setEditingMerchant({ ...editingMerchant, maxProducts: e.target.value })}
                    placeholder="Blank = plan default"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium">Max Blogs</label>
                  <Input
                    type="number"
                    min={-1}
                    value={editingMerchant.maxBlogs}
                    onChange={(e) => setEditingMerchant({ ...editingMerchant, maxBlogs: e.target.value })}
                    placeholder="Blank = plan default"
                    className="h-8 text-xs"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="font-medium">Custom Domain (optional)</label>
                <Input
                  value={editingMerchant.customDomain}
                  onChange={(e) => setEditingMerchant({ ...editingMerchant, customDomain: e.target.value })}
                  placeholder="shop.brand.com"
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1 border-t pt-2">
                <label className="font-medium">Owner Email</label>
                <Input
                  type="email"
                  value={editingMerchant.ownerEmail}
                  onChange={(e) => setEditingMerchant({ ...editingMerchant, ownerEmail: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">New Password (leave blank to keep current)</label>
                <Input
                  type="password"
                  value={editingMerchant.ownerPassword}
                  onChange={(e) => setEditingMerchant({ ...editingMerchant, ownerPassword: e.target.value })}
                  placeholder="Min 8 characters"
                  className="h-8 text-xs"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setEditingMerchant(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!editingMerchant || busyId === editingMerchant.id}
              onClick={() => void saveMerchantModal()}
            >
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Merchant Modal */}
      <Dialog open={!!newMerchant} onOpenChange={(open) => !open && setNewMerchant(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Provision New Merchant Store</DialogTitle>
            <DialogDescription className="text-xs">
              Create a new merchant store, assign its plan, and create its Store Owner login.
            </DialogDescription>
          </DialogHeader>
          {newMerchant && (
            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-medium">Store Name</label>
                <Input
                  value={newMerchant.name}
                  onChange={(e) => setNewMerchant({ ...newMerchant, name: e.target.value })}
                  placeholder="Lunar Pillow"
                  className="h-8 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="font-medium">Subdomain Slug</label>
                  <Input
                    value={newMerchant.slug}
                    onChange={(e) => setNewMerchant({ ...newMerchant, slug: e.target.value })}
                    placeholder="lunarpillow"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium">Plan</label>
                  <select
                    value={newMerchant.plan}
                    onChange={(e) => setNewMerchant({ ...newMerchant, plan: e.target.value })}
                    className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-1 border-t pt-2">
                <label className="font-medium">Owner Email</label>
                <Input
                  type="email"
                  value={newMerchant.ownerEmail}
                  onChange={(e) => setNewMerchant({ ...newMerchant, ownerEmail: e.target.value })}
                  placeholder="owner@example.com"
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">Owner Password</label>
                <Input
                  type="password"
                  value={newMerchant.ownerPassword}
                  onChange={(e) => setNewMerchant({ ...newMerchant, ownerPassword: e.target.value })}
                  placeholder="Min 8 characters"
                  className="h-8 text-xs"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setNewMerchant(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!newMerchant || busyId === "create"}
              onClick={() => void createMerchantModal()}
            >
              {busyId === "create" ? "Creating..." : "Create Merchant"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Merchant Confirmation Modal */}
      <Dialog open={!!deletingMerchant} onOpenChange={(open) => !open && setDeletingMerchant(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base text-destructive">Delete Merchant Store</DialogTitle>
            <DialogDescription className="text-xs">
              This action permanently removes{" "}
              <strong className="text-foreground">{deletingMerchant?.tenant.name}</strong> (
              {deletingMerchant?.tenant.subdomain}). Type the merchant&apos;s owner email{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-foreground">
                {deletingMerchant?.tenant.ownerEmail}
              </code>{" "}
              to confirm.
            </DialogDescription>
          </DialogHeader>
          {deletingMerchant && (
            <div className="space-y-2 text-xs">
              <label className="font-medium">Merchant Owner Email</label>
              <Input
                type="email"
                value={deletingMerchant.confirmEmail}
                onChange={(e) =>
                  setDeletingMerchant({ ...deletingMerchant, confirmEmail: e.target.value })
                }
                placeholder={deletingMerchant.tenant.ownerEmail}
                className="h-8 text-xs"
                autoFocus
              />
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setDeletingMerchant(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={
                !deletingMerchant ||
                deletingMerchant.confirmEmail.trim().toLowerCase() !==
                  deletingMerchant.tenant.ownerEmail.trim().toLowerCase() ||
                busyId === deletingMerchant.tenant.id
              }
              onClick={() => void confirmDeleteMerchant()}
            >
              {deletingMerchant && busyId === deletingMerchant.tenant.id ? "Deleting..." : "Delete Merchant"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
