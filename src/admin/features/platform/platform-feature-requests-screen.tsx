"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckIcon, LightbulbIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "../../lib/format";
import { notifyError, notifySaved } from "../../lib/notify";
import { API_URL } from "../../store/base-api";

type FeatureStatus = "OPEN" | "UNDER_REVIEW" | "PLANNED" | "IN_PROGRESS" | "SHIPPED" | "DECLINED";

type PlatformFeatureRequest = {
  id: string;
  tenantId: string;
  storeName: string;
  authorEmail: string;
  authorName: string | null;
  title: string;
  category: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  description: string;
  status: FeatureStatus;
  adminNote: string | null;
  createdAt: string;
};

const STATUS_BADGE: Record<FeatureStatus, "default" | "secondary" | "outline" | "destructive"> = {
  OPEN: "outline",
  UNDER_REVIEW: "secondary",
  PLANNED: "secondary",
  IN_PROGRESS: "default",
  SHIPPED: "default",
  DECLINED: "destructive",
};

export function PlatformFeatureRequestsScreen() {
  const [items, setItems] = useState<PlatformFeatureRequest[]>([]);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = filterStatus !== "ALL" ? `?status=${encodeURIComponent(filterStatus)}` : "";
      const res = await fetch(`${API_URL}/v1/platform/feature-requests${qs}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to load merchant feature requests");
      const data = (await res.json()) as PlatformFeatureRequest[];
      setItems(data);
      setNotes(Object.fromEntries(data.map((d) => [d.id, d.adminNote ?? ""])));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load feature requests");
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    void load();
  }, [load]);

  async function updateRequest(id: string, patch: { status?: FeatureStatus; adminNote?: string }) {
    setSavingId(id);
    try {
      const res = await fetch(`${API_URL}/v1/platform/feature-requests/${encodeURIComponent(id)}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const updated = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((updated as { message?: string }).message ?? "Could not update request");
      setItems((prev) => prev.map((it) => (it.id === id ? (updated as PlatformFeatureRequest) : it)));
      notifySaved("Feature request updated");
    } catch (e) {
      notifyError(e);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Merchant Feature Requests</h1>
          <p className="text-sm text-muted-foreground">
            Review feature ideas submitted by store owners and publish roadmap status updates.
          </p>
        </div>
        <Select value={filterStatus} onValueChange={(v) => v && setFilterStatus(v)}>
          <SelectTrigger size="sm" className="w-[180px]" aria-label="Filter by status">
            <SelectValue>{filterStatus === "ALL" ? "All statuses" : filterStatus}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All statuses</SelectItem>
            <SelectItem value="OPEN">OPEN</SelectItem>
            <SelectItem value="UNDER_REVIEW">UNDER_REVIEW</SelectItem>
            <SelectItem value="PLANNED">PLANNED</SelectItem>
            <SelectItem value="IN_PROGRESS">IN_PROGRESS</SelectItem>
            <SelectItem value="SHIPPED">SHIPPED</SelectItem>
            <SelectItem value="DECLINED">DECLINED</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <LightbulbIcon className="size-4 text-primary" aria-hidden />
            All merchant requests
          </CardTitle>
          <CardDescription>Updates are visible immediately in each merchant&apos;s admin console.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-28 w-full" />)
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No feature requests submitted yet.</p>
          ) : (
            items.map((item) => (
              <div key={item.id} className="rounded-lg border p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold">{item.title}</h3>
                      <Badge variant="outline" className="text-[10px]">
                        {item.category}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">
                        {item.priority}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">{item.storeName}</span>
                      <span>({item.authorEmail})</span>
                      <span>·</span>
                      <span>{formatDateTime(item.createdAt)}</span>
                    </div>
                  </div>
                  <Badge variant={STATUS_BADGE[item.status]}>{item.status}</Badge>
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground whitespace-pre-line">{item.description}</p>

                <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                  <Select
                    value={item.status}
                    disabled={savingId === item.id}
                    onValueChange={(v) => v && void updateRequest(item.id, { status: v as FeatureStatus })}
                  >
                    <SelectTrigger size="sm" className="w-[170px]" aria-label="Feature request status">
                      <SelectValue>{item.status}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OPEN">OPEN</SelectItem>
                      <SelectItem value="UNDER_REVIEW">UNDER_REVIEW</SelectItem>
                      <SelectItem value="PLANNED">PLANNED</SelectItem>
                      <SelectItem value="IN_PROGRESS">IN_PROGRESS</SelectItem>
                      <SelectItem value="SHIPPED">SHIPPED</SelectItem>
                      <SelectItem value="DECLINED">DECLINED</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    value={notes[item.id] ?? ""}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                    placeholder="Write response note visible to the merchant..."
                    className="h-8 flex-1 min-w-[220px] text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={savingId === item.id}
                    onClick={() => void updateRequest(item.id, { adminNote: notes[item.id] ?? "" })}
                  >
                    <CheckIcon /> Save note
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
