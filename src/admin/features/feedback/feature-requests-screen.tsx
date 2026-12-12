"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { LightbulbIcon, SendIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "../../components/console-shell";
import { formatDateTime } from "../../lib/format";
import { notifyError, notifySaved } from "../../lib/notify";
import { API_URL } from "../../store/base-api";

type FeaturePriority = "LOW" | "MEDIUM" | "HIGH";
type FeatureStatus = "OPEN" | "UNDER_REVIEW" | "PLANNED" | "IN_PROGRESS" | "SHIPPED" | "DECLINED";

type FeatureRequest = {
  id: string;
  title: string;
  category: string;
  priority: FeaturePriority;
  description: string;
  status: FeatureStatus;
  adminNote: string | null;
  createdAt: string;
};

const CATEGORIES = ["Storefront", "Page Builder", "Catalog & Products", "Orders & Checkout", "Payments", "Marketing", "Other"];

const STATUS_BADGE: Record<FeatureStatus, "default" | "secondary" | "outline" | "destructive"> = {
  OPEN: "outline",
  UNDER_REVIEW: "secondary",
  PLANNED: "secondary",
  IN_PROGRESS: "default",
  SHIPPED: "default",
  DECLINED: "destructive",
};

const STATUS_LABEL: Record<FeatureStatus, string> = {
  OPEN: "Open",
  UNDER_REVIEW: "Under review",
  PLANNED: "Planned",
  IN_PROGRESS: "In progress",
  SHIPPED: "Shipped",
  DECLINED: "Declined",
};

function requestHeaders() {
  return {
    "Content-Type": "application/json",
    ...(typeof window !== "undefined" ? { "x-tenant-host": window.location.host } : {}),
  };
}

export function FeatureRequestsScreen() {
  const [items, setItems] = useState<FeatureRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]!);
  const [priority, setPriority] = useState<FeaturePriority>("MEDIUM");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/v1/admin/feature-requests`, {
        credentials: "include",
        headers: requestHeaders(),
      });
      if (!res.ok) throw new Error("Failed to load feature requests");
      setItems((await res.json()) as FeatureRequest[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load feature requests");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/v1/admin/feature-requests`, {
        method: "POST",
        credentials: "include",
        headers: requestHeaders(),
        body: JSON.stringify({
          title: title.trim(),
          category,
          priority,
          description: description.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { message?: string }).message ?? "Could not submit feature request");
      setItems((prev) => [data as FeatureRequest, ...prev]);
      setTitle("");
      setDescription("");
      setPriority("MEDIUM");
      notifySaved("Feature request submitted to the Voryntis product team");
    } catch (e) {
      notifyError(e);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Request a Feature"
        description="Suggest improvements or new capabilities for Voryntis and track their status from our product team."
      />
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] items-start">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <LightbulbIcon className="size-4 text-primary" aria-hidden />
              Submit a new request
            </CardTitle>
            <CardDescription>Tell us what would make running your store faster or easier.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="fr-title">Feature title *</Label>
                <Input
                  id="fr-title"
                  required
                  minLength={3}
                  maxLength={160}
                  value={title}
                  placeholder="e.g. Bulk discount rules by collection"
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="fr-category">Area</Label>
                  <Select value={category} onValueChange={(v) => v && setCategory(v)}>
                    <SelectTrigger id="fr-category">
                      <SelectValue>{category}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="fr-priority">Priority</Label>
                  <Select value={priority} onValueChange={(v) => v && setPriority(v as FeaturePriority)}>
                    <SelectTrigger id="fr-priority">
                      <SelectValue>{priority}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fr-description">Details &amp; use case *</Label>
                <Textarea
                  id="fr-description"
                  required
                  minLength={10}
                  maxLength={4000}
                  rows={5}
                  value={description}
                  placeholder="Describe the workflow you need and why it helps your store..."
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <Button type="submit" disabled={submitting} className="w-full">
                <SendIcon /> {submitting ? "Submitting…" : "Submit feature request"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Your submitted requests</CardTitle>
            <CardDescription>Updates from the platform team appear here.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-24 w-full" />)
            ) : items.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No feature requests yet. Use the form on the left to submit your first idea.
              </p>
            ) : (
              items.map((item) => (
                <div key={item.id} className="rounded-lg border p-4 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <h3 className="text-sm font-semibold">{item.title}</h3>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        <span>{item.category}</span>
                        <span>·</span>
                        <span>Priority: {item.priority}</span>
                        <span>·</span>
                        <span>{formatDateTime(item.createdAt)}</span>
                      </div>
                    </div>
                    <Badge variant={STATUS_BADGE[item.status]}>{STATUS_LABEL[item.status]}</Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground whitespace-pre-line">{item.description}</p>
                  {item.adminNote && (
                    <div className="rounded-md bg-muted/60 px-3 py-2 text-xs">
                      <span className="font-semibold">Platform team note: </span>
                      <span>{item.adminNote}</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
