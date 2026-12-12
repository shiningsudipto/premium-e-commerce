"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircleIcon, CheckIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Can } from "../../components/can";
import { PageHeader } from "../../components/console-shell";
import { formatDateTime } from "../../lib/format";
import { notifyError, notifySaved } from "../../lib/notify";
import { API_URL } from "../../store/base-api";

type IssueStatus = "OPEN" | "INVESTIGATING" | "RESOLVED" | "CLOSED";

type IssueReport = {
  id: string;
  reporterName: string | null;
  reporterEmail: string;
  orderNumber: string | null;
  category: string;
  title: string;
  description: string;
  pageUrl: string | null;
  status: IssueStatus;
  resolutionNote: string | null;
  createdAt: string;
};

const STATUS_BADGE: Record<IssueStatus, "default" | "secondary" | "outline" | "destructive"> = {
  OPEN: "destructive",
  INVESTIGATING: "secondary",
  RESOLVED: "default",
  CLOSED: "outline",
};

function requestHeaders() {
  return {
    "Content-Type": "application/json",
    ...(typeof window !== "undefined" ? { "x-tenant-host": window.location.host } : {}),
  };
}

export function IssueReportsScreen() {
  const [items, setItems] = useState<IssueReport[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = filterStatus !== "ALL" ? `?status=${encodeURIComponent(filterStatus)}` : "";
      const res = await fetch(`${API_URL}/v1/admin/issues${qs}`, {
        credentials: "include",
        headers: requestHeaders(),
      });
      if (!res.ok) throw new Error("Failed to load issue reports");
      const data = (await res.json()) as IssueReport[];
      setItems(data);
      setNotes(Object.fromEntries(data.map((d) => [d.id, d.resolutionNote ?? ""])));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load issue reports");
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    void load();
  }, [load]);

  async function updateIssue(id: string, patch: { status?: IssueStatus; resolutionNote?: string }) {
    setSavingId(id);
    try {
      const res = await fetch(`${API_URL}/v1/admin/issues/${encodeURIComponent(id)}`, {
        method: "PATCH",
        credentials: "include",
        headers: requestHeaders(),
        body: JSON.stringify(patch),
      });
      const updated = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((updated as { message?: string }).message ?? "Could not update issue");
      setItems((prev) => prev.map((it) => (it.id === id ? (updated as IssueReport) : it)));
      notifySaved("Issue report updated");
    } catch (e) {
      notifyError(e);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Customer Issue Reports"
        description="Issues reported by shoppers on your storefront (/report-issue)."
        actions={
          <Select value={filterStatus} onValueChange={(v) => v && setFilterStatus(v)}>
            <SelectTrigger size="sm" className="w-[170px]" aria-label="Filter by status">
              <SelectValue>{filterStatus === "ALL" ? "All statuses" : filterStatus}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              <SelectItem value="OPEN">Open</SelectItem>
              <SelectItem value="INVESTIGATING">Investigating</SelectItem>
              <SelectItem value="RESOLVED">Resolved</SelectItem>
              <SelectItem value="CLOSED">Closed</SelectItem>
            </SelectContent>
          </Select>
        }
      />
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertCircleIcon className="size-4 text-primary" aria-hidden />
            Reported issues
          </CardTitle>
          <CardDescription>Review details, update status, and record resolution notes.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-28 w-full" />)
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No customer issue reports found.</p>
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
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{item.reporterName ? `${item.reporterName} (${item.reporterEmail})` : item.reporterEmail}</span>
                      {item.orderNumber && (
                        <>
                          <span>·</span>
                          <span className="font-mono">Order: {item.orderNumber}</span>
                        </>
                      )}
                      <span>·</span>
                      <span>{formatDateTime(item.createdAt)}</span>
                    </div>
                  </div>
                  <Badge variant={STATUS_BADGE[item.status]}>{item.status}</Badge>
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground whitespace-pre-line">{item.description}</p>
                {item.pageUrl && (
                  <p className="truncate font-mono text-[11px] text-muted-foreground">URL: {item.pageUrl}</p>
                )}

                <Can permission="orders.write">
                  <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                    <Select
                      value={item.status}
                      disabled={savingId === item.id}
                      onValueChange={(v) => v && void updateIssue(item.id, { status: v as IssueStatus })}
                    >
                      <SelectTrigger size="sm" className="w-[160px]" aria-label="Issue status">
                        <SelectValue>{item.status}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="OPEN">OPEN</SelectItem>
                        <SelectItem value="INVESTIGATING">INVESTIGATING</SelectItem>
                        <SelectItem value="RESOLVED">RESOLVED</SelectItem>
                        <SelectItem value="CLOSED">CLOSED</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      value={notes[item.id] ?? ""}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      placeholder="Add internal resolution note..."
                      className="h-8 flex-1 min-w-[200px] text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={savingId === item.id}
                      onClick={() => void updateIssue(item.id, { resolutionNote: notes[item.id] ?? "" })}
                    >
                      <CheckIcon /> Save note
                    </Button>
                  </div>
                </Can>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </>
  );
}
