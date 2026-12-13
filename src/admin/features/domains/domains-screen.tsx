"use client";

import { useState } from "react";
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  ClockIcon,
  ExternalLinkIcon,
  GlobeIcon,
  HelpCircleIcon,
  PlusIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  StarIcon,
  Trash2Icon,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "cn";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  useDeleteV1AdminDomainsIdMutation,
  useGetV1AdminDomainsQuery,
  usePostV1AdminDomainsIdCheckMutation,
  usePostV1AdminDomainsMutation,
  usePutV1AdminDomainsPrimaryMutation,
  type GetV1AdminDomainsApiResponse,
} from "../../store/api.generated";
import { useCan } from "../../components/can";
import { ConfirmDialog } from "../../components/confirm-dialog";
import { formatDateTime } from "../../lib/format";
import { notifyError, notifySaved } from "../../lib/notify";
import { DnsRecordsTable } from "./dns-records-view";

type DomainItem = GetV1AdminDomainsApiResponse["domains"][number];

export function DomainsScreen() {
  const canEdit = useCan("settings.write");

  const { data, isLoading, error, refetch } = useGetV1AdminDomainsQuery({});
  const [connectDomain, { isLoading: isConnecting }] = usePostV1AdminDomainsMutation();
  const [checkDomain, { isLoading: isChecking }] = usePostV1AdminDomainsIdCheckMutation();
  const [setPrimary, { isLoading: isSettingPrimary }] = usePutV1AdminDomainsPrimaryMutation();
  const [deleteDomain, { isLoading: isDeleting }] = useDeleteV1AdminDomainsIdMutation();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [domainInput, setDomainInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);

  const [activeDnsDomain, setActiveDnsDomain] = useState<DomainItem | null>(null);
  const [checkingDomainId, setCheckingDomainId] = useState<string | null>(null);

  const handleOpenConnect = () => {
    setDomainInput("");
    setInputError(null);
    setDialogOpen(true);
  };

  const cleanHostname = (val: string) => {
    return val
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "")
      .replace(/:\d+$/, "");
  };

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cleanHostname(domainInput);
    if (!cleaned) {
      setInputError("Please enter a domain name.");
      return;
    }
    if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(cleaned)) {
      setInputError("Please enter a valid domain name (e.g., yourstore.com or shop.yourstore.com).");
      return;
    }

    try {
      const res = await connectDomain({ body: { hostname: cleaned } }).unwrap();
      notifySaved(`Domain ${res.hostname} added.`);
      setDialogOpen(false);
      setActiveDnsDomain(res);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleCheckDns = async (domain: DomainItem) => {
    setCheckingDomainId(domain.id);
    try {
      const res = await checkDomain({ id: domain.id }).unwrap();
      if (res.status === "ACTIVE") {
        toast.success(`Domain ${res.hostname} is verified and active!`);
      } else {
        toast.info(`DNS records for ${res.hostname} are not detected yet. Check the records below.`);
      }
    } catch (err) {
      notifyError(err);
    } finally {
      setCheckingDomainId(null);
    }
  };

  const handleMakePrimary = async (domainId: string | null, hostname: string) => {
    try {
      await setPrimary({ body: { domainId } }).unwrap();
      notifySaved(`${hostname} is now the primary domain.`);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleDelete = async (domain: DomainItem) => {
    try {
      await deleteDomain({ id: domain.id }).unwrap();
      notifySaved(`Domain ${domain.hostname} disconnected.`);
      if (activeDnsDomain?.id === domain.id) {
        setActiveDnsDomain(null);
      }
    } catch (err) {
      notifyError(err);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-5xl">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Alert variant="destructive">
        <AlertCircleIcon className="h-4 w-4" />
        <AlertTitle>Error loading domains</AlertTitle>
        <AlertDescription>
          Unable to fetch domain configuration. Please check your network or try again.
        </AlertDescription>
      </Alert>
    );
  }

  const { platform, primaryUrl, canConnect, domains } = data;

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Overview card */}
      <Card>
        <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <GlobeIcon className="h-5 w-5 text-primary" />
              Primary Storefront Address
            </CardTitle>
            <CardDescription className="mt-1">
              Shoppers are redirected to this domain. Canonical tags, sitemaps, and store links use this URL.
            </CardDescription>
          </div>
          {canEdit && (
            <Button onClick={handleOpenConnect} disabled={isConnecting} className="shrink-0 gap-1.5">
              <PlusIcon className="h-4 w-4" />
              Connect domain
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-muted/30 border">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-base font-semibold text-foreground">{primaryUrl}</span>
                <Badge variant="default" className="text-xs">
                  Primary
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                All alternate connected addresses automatically redirect visitors to this address.
              </p>
            </div>
            <a
              href={primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "gap-1.5 self-start sm:self-auto shrink-0",
              )}
            >
              <span>Visit store</span>
              <ExternalLinkIcon className="h-3.5 w-3.5 text-muted-foreground" />
            </a>
          </div>
        </CardContent>
      </Card>

      {/* Free Platform Subdomain Card */}
      {platform && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium flex items-center gap-2">
              <ShieldCheckIcon className="h-4 w-4 text-muted-foreground" />
              Platform Subdomain
            </CardTitle>
            <CardDescription>
              Your default hosted address provided free by the platform. Always active with automatic SSL.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg border bg-card">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-medium">{platform.hostname}</span>
                  <Badge variant="outline" className="text-xs">
                    Platform Free
                  </Badge>
                  {platform.isPrimary && (
                    <Badge variant="default" className="text-xs">
                      Primary
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  SSL certificate managed automatically by wildcard platform routing.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={platform.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "gap-1 text-xs")}
                >
                  <span>Visit</span>
                  <ExternalLinkIcon className="h-3.5 w-3.5" />
                </a>
                {canEdit && !platform.isPrimary && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    disabled={isSettingPrimary}
                    onClick={() => handleMakePrimary(null, platform.hostname)}
                  >
                    Make primary
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Connected Custom Domains */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold">Custom Domains</CardTitle>
              <CardDescription className="mt-1">
                Connect domains you own (e.g., <code className="text-xs bg-muted px-1 py-0.5 rounded">yourbrand.com</code> or{" "}
                <code className="text-xs bg-muted px-1 py-0.5 rounded">shop.yourbrand.com</code>).
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => refetch()} title="Refresh list" className="h-8 w-8 p-0">
              <RefreshCwIcon className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {!canConnect && (
            <Alert className="mb-2">
              <HelpCircleIcon className="h-4 w-4" />
              <AlertTitle>Configuration notice</AlertTitle>
              <AlertDescription className="text-xs">
                Custom domain CNAME or A targets have not been specified in platform settings (
                <code className="bg-muted px-1 py-0.5 rounded">CUSTOM_DOMAIN_TARGET</code> /{" "}
                <code className="bg-muted px-1 py-0.5 rounded">CUSTOM_DOMAIN_IPS</code>). You can still add domains, but DNS
                verification requires server target routing to be configured.
              </AlertDescription>
            </Alert>
          )}

          {domains.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center space-y-3">
              <div className="mx-auto w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                <GlobeIcon className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium">No custom domains connected</p>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Bring your own domain to build a strong brand presence. It takes only a few minutes to connect.
                </p>
              </div>
              {canEdit && (
                <Button size="sm" onClick={handleOpenConnect} className="gap-1.5 mt-2">
                  <PlusIcon className="h-4 w-4" />
                  Connect custom domain
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {domains.map((dom) => {
                const isActive = dom.status === "ACTIVE";
                const isCheckThis = checkingDomainId === dom.id;

                return (
                  <div
                    key={dom.id}
                    className="rounded-lg border p-4 space-y-3 bg-card hover:border-primary/40 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-sm font-semibold">{dom.hostname}</span>
                          {isActive ? (
                            <Badge variant="default" className="text-xs bg-emerald-600 hover:bg-emerald-700 gap-1">
                              <CheckCircle2Icon className="h-3 w-3" />
                              Connected
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs text-amber-600 border-amber-300 gap-1">
                              <ClockIcon className="h-3 w-3" />
                              Pending verification
                            </Badge>
                          )}
                          {dom.isPrimary && (
                            <Badge variant="default" className="text-xs">
                              Primary
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                          <span>Added {formatDateTime(dom.createdAt)}</span>
                          {dom.verifiedAt && <span>Verified {formatDateTime(dom.verifiedAt)}</span>}
                          {dom.lastCheckedAt && <span>Checked {formatDateTime(dom.lastCheckedAt)}</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs gap-1.5 h-8"
                          onClick={() => setActiveDnsDomain(dom)}
                        >
                          DNS Records
                        </Button>

                        {canEdit && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-xs gap-1.5 h-8"
                              disabled={isCheckThis}
                              onClick={() => handleCheckDns(dom)}
                            >
                              <RefreshCwIcon className={`h-3.5 w-3.5 ${isCheckThis ? "animate-spin" : ""}`} />
                              {isCheckThis ? "Checking..." : "Verify DNS"}
                            </Button>

                            {isActive && !dom.isPrimary && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-xs gap-1 h-8"
                                disabled={isSettingPrimary}
                                onClick={() => handleMakePrimary(dom.id, dom.hostname)}
                              >
                                <StarIcon className="h-3.5 w-3.5 text-muted-foreground" />
                                Make primary
                              </Button>
                            )}

                            <ConfirmDialog
                              title={`Disconnect domain ${dom.hostname}?`}
                              description={`Are you sure you want to disconnect ${dom.hostname}? Traffic to this domain will no longer be routed to your store.`}
                              confirmLabel="Disconnect"
                              destructive
                              onConfirm={() => handleDelete(dom)}
                              trigger={
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-xs text-destructive hover:text-destructive h-8 px-2"
                                  disabled={isDeleting}
                                >
                                  <Trash2Icon className="h-3.5 w-3.5" />
                                </Button>
                              }
                            />
                          </>
                        )}
                      </div>
                    </div>

                    {/* Show error notification if DNS verification failed */}
                    {dom.lastError && !isActive && (
                      <Alert variant="destructive" className="py-2 px-3 text-xs">
                        <AlertCircleIcon className="h-3.5 w-3.5" />
                        <AlertDescription className="text-xs">
                          {dom.lastError} — Click <strong>DNS Records</strong> to verify the required settings.
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Connect Domain Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleConnectSubmit}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <GlobeIcon className="h-5 w-5 text-primary" />
                Connect existing domain
              </DialogTitle>
              <DialogDescription>
                Enter the domain name you purchased from your registrar (e.g. GoDaddy, Namecheap, Google Domains).
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-4">
              <Field>
                <FieldLabel>Domain Name</FieldLabel>
                <Input
                  value={domainInput}
                  onChange={(e) => {
                    setDomainInput(e.target.value);
                    if (inputError) setInputError(null);
                  }}
                  placeholder="e.g. rahimfashion.com or shop.rahimfashion.com"
                  autoFocus
                  className="font-mono text-sm"
                />
                <FieldDescription>
                  Enter the domain without <code className="text-xs">https://</code> or trailing slashes.
                </FieldDescription>
                {inputError && <FieldError>{inputError}</FieldError>}
              </Field>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isConnecting}>
                {isConnecting ? "Connecting..." : "Next: View DNS records"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View DNS Records Dialog */}
      {activeDnsDomain && (
        <Dialog open={!!activeDnsDomain} onOpenChange={(open) => !open && setActiveDnsDomain(null)}>
          <DialogContent className="sm:max-w-3xl overflow-hidden">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <GlobeIcon className="h-5 w-5 text-primary" />
                DNS configuration for {activeDnsDomain.hostname}
              </DialogTitle>
              <DialogDescription>
                Add these records in your domain provider’s DNS settings.
              </DialogDescription>
            </DialogHeader>

            <div className="min-w-0 py-2">
              <DnsRecordsTable records={activeDnsDomain.records} hostname={activeDnsDomain.hostname} />
            </div>

            <DialogFooter className="flex-row flex-wrap items-center justify-between gap-2 sm:justify-between">
              <div className="text-xs text-muted-foreground">
                Status:{" "}
                <span className="font-semibold text-foreground">
                  {activeDnsDomain.status === "ACTIVE" ? "Connected" : "Pending DNS Propagation"}
                </span>
              </div>
              <div className="flex gap-2">
                {canEdit && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={checkingDomainId === activeDnsDomain.id}
                    onClick={() => handleCheckDns(activeDnsDomain)}
                    className="gap-1.5"
                  >
                    <RefreshCwIcon
                      className={`h-3.5 w-3.5 ${checkingDomainId === activeDnsDomain.id ? "animate-spin" : ""}`}
                    />
                    Verify records now
                  </Button>
                )}
                <Button size="sm" onClick={() => setActiveDnsDomain(null)}>
                  Done
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
