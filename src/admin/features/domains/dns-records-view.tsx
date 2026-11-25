"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon, HelpCircleIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import type { GetV1AdminDomainsApiResponse } from "../../store/api.generated";

type DomainRecord = GetV1AdminDomainsApiResponse["domains"][number]["records"][number];

export function DnsRecordsTable({ records, hostname }: { records: DomainRecord[]; hostname: string }) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copy = (val: string, key: string, label: string) => {
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    toast.success(`Copied ${label} to clipboard`);
    setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 2000);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[90px]">Type</TableHead>
              <TableHead className="w-[140px]">Host / Name</TableHead>
              <TableHead>Value / Points to</TableHead>
              <TableHead className="w-[110px]">Purpose</TableHead>
              <TableHead className="w-[80px] text-right">Copy</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.map((r, i) => {
              const key = `${r.type}-${r.name}-${i}`;
              return (
                <TableRow key={key}>
                  <TableCell>
                    <Badge variant="outline" className="font-mono text-xs font-semibold">
                      {r.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs font-medium text-foreground">
                    <div className="flex items-center gap-1.5">
                      <span>{r.name}</span>
                      <button
                        type="button"
                        onClick={() => copy(r.name, `${key}-name`, "record name")}
                        className="text-muted-foreground hover:text-foreground"
                        title="Copy record name"
                      >
                        {copiedKey === `${key}-name` ? (
                          <CheckIcon className="h-3 w-3 text-green-600" />
                        ) : (
                          <CopyIcon className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs break-all text-muted-foreground">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-foreground">{r.value}</span>
                      <button
                        type="button"
                        onClick={() => copy(r.value, `${key}-val`, "record value")}
                        className="text-muted-foreground hover:text-foreground shrink-0"
                        title="Copy record value"
                      >
                        {copiedKey === `${key}-val` ? (
                          <CheckIcon className="h-3 w-3 text-green-600" />
                        ) : (
                          <CopyIcon className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground capitalize">
                      {r.purpose === "verify" ? "Ownership check" : "Routing"}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() => copy(r.value, `${key}-all`, "record value")}
                    >
                      {copiedKey === `${key}-all` ? "Copied" : "Copy"}
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground space-y-1">
        <p className="font-medium text-foreground flex items-center gap-1.5">
          <HelpCircleIcon className="h-3.5 w-3.5 text-muted-foreground" />
          Where do I add these records?
        </p>
        <p>
          Log in to your domain provider (e.g., Namecheap, Cloudflare, GoDaddy, Google Domains) and navigate to the DNS
          settings for <span className="font-mono font-medium text-foreground">{hostname}</span>. Add the records listed
          above. DNS changes usually take 2 to 15 minutes, but can take up to 24 hours to propagate globally.
        </p>
      </div>
    </div>
  );
}
