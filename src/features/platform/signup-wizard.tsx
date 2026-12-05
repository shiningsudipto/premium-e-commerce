"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  CheckIcon,
  CopyIcon,
  CreditCardIcon,
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  GlobeIcon,
  Loader2Icon,
  RefreshCwIcon,
  ShieldCheckIcon,
  SparklesIcon,
  StoreIcon,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "cn";
import { toast } from "sonner";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const PLATFORM_DOMAIN = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN ?? "premiumecom.shop";

type SubdomainCheckResult = {
  available: boolean;
  slug: string;
  subdomain: string;
  reason?: string;
  suggestions?: string[];
};

type ProvisionResult = {
  id: string;
  slug: string;
  name: string;
  plan: string;
  subdomain: string;
  storeUrl: string;
  adminUrl: string;
  ownerEmail: string;
  temporaryPassword?: string;
};

const PLANS = [
  {
    id: "starter",
    name: "Starter",
    tagline: "Perfect for new boutique brands",
    priceBdt: 1990,
    priceUsd: 19,
    features: [
      "1 Store Market (Bangladesh or Global)",
      "Up to 50 Products & Collections",
      "Free SSL & Platform Subdomain",
      "Cash on Delivery",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    tagline: "For brands scaling traffic and revenue",
    priceBdt: 4990,
    priceUsd: 49,
    popular: true,
    features: [
      "Connect Your Custom Domain (yourstore.com)",
      "Up to 100 Products & Inventory",
      "bKash, Nagad & Cards Support",
      "Bangla & English Storefront",
      "Promotions & Affiliate Marketing Engine",
      "Priority Cloud Support",
    ],
  },
  {
    id: "pro",
    name: "Enterprise Pro",
    tagline: "Maximum speed, volume & custom B2B tiers",
    priceBdt: 9990,
    priceUsd: 99,
    features: [
      "Everything in Growth",
      "Multiple International Currencies",
      "Wholesale & B2B Price Lists",
      "Dedicated Container Capacity",
      "24/7 Priority Manager & 99.9% SLA",
    ],
  },
];

export function SignupWizard({ initialPlan = "growth" }: { initialPlan?: string }) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Form State
  const [storeName, setStoreName] = useState("");
  const [slug, setSlug] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(initialPlan);

  // Subdomain Validation State
  const [isCheckingSlug, setIsCheckingSlug] = useState(false);
  const [slugStatus, setSlugStatus] = useState<SubdomainCheckResult | null>(null);

  // Provisioning State
  const [provisionProgress, setProvisionProgress] = useState(0);
  const [provisionStepText, setProvisionStepText] = useState("");
  const [provisionResult, setProvisionResult] = useState<ProvisionResult | null>(null);
  const [provisionError, setProvisionError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Auto-generate slug from store name
  const handleStoreNameChange = (val: string) => {
    setStoreName(val);
    if (!slug || slug === formatSlug(storeName)) {
      setSlug(formatSlug(val));
    }
  };

  const formatSlug = (val: string) => {
    return val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  };

  // Debounced Subdomain Check
  useEffect(() => {
    if (!slug || slug.length < 3) {
      setSlugStatus(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingSlug(true);
      try {
        const res = await fetch(`${API_BASE}/v1/platform/check-subdomain?slug=${encodeURIComponent(slug)}`);
        if (res.ok) {
          const data: SubdomainCheckResult = await res.json();
          setSlugStatus(data);
        } else {
          setSlugStatus({
            available: true,
            slug,
            subdomain: `${slug}.${PLATFORM_DOMAIN}`,
            suggestions: [],
          });
        }
      } catch {
        // Fallback for offline/local simulation
        setSlugStatus({
          available: true,
          slug,
          subdomain: `${slug}.${PLATFORM_DOMAIN}`,
          suggestions: [],
        });
      } finally {
        setIsCheckingSlug(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [slug]);

  const canProceedStep1 = storeName.trim().length > 0 && slug.length >= 3 && slugStatus?.available;
  const canProceedStep2 = ownerName.trim().length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail) && ownerPassword.length >= 8;

  // Handle final store creation
  const handleStartCreation = async () => {
    setStep(4);
    setProvisionError(null);
    setProvisionProgress(15);
    setProvisionStepText("Allocating tenant resources & SSL certificates...");

    try {
      setTimeout(() => {
        setProvisionProgress(45);
        setProvisionStepText("Creating isolated PostgreSQL database...");
      }, 900);

      setTimeout(() => {
        setProvisionProgress(75);
        setProvisionStepText("Installing commerce catalog & security keys...");
      }, 1900);

      const res = await fetch(`${API_BASE}/v1/platform/provision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          name: storeName,
          ownerEmail,
          ownerPassword,
          plan: selectedPlan,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Failed to provision store instance");
      }

      const result: ProvisionResult = await res.json();

      setTimeout(() => {
        setProvisionProgress(100);
        setProvisionStepText("Store ready!");
        setProvisionResult(result);
        setStep(5);
        toast.success(`Store ${result.name} is now live!`);
      }, 2600);
    } catch (err: any) {
      setProvisionError(err.message || "An unexpected error occurred while creating your store.");
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 py-8">
      {/* Progress Steps Header */}
      {step < 5 && (
        <div className="mb-8">
          <div className="flex items-center justify-between max-w-md mx-auto mb-3">
            {[
              { num: 1, label: "Store" },
              { num: 2, label: "Account" },
              { num: 3, label: "Plan" },
              { num: 4, label: "Launch" },
            ].map((s) => (
              <div key={s.num} className="flex items-center gap-2">
                <div
                  className={cn(
                    "w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all",
                    step === s.num
                      ? "bg-primary text-primary-foreground ring-4 ring-primary/20"
                      : step > s.num
                        ? "bg-primary/15 text-primary border border-primary/30"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  {step > s.num ? <CheckIcon className="h-4 w-4" /> : s.num}
                </div>
                <span className={cn("text-xs font-medium hidden sm:inline", step === s.num ? "text-foreground font-semibold" : "text-muted-foreground")}>
                  {s.label}
                </span>
              </div>
            ))}
          </div>
          <div className="w-full bg-muted h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-primary h-full transition-all duration-300"
              style={{ width: `${((step - 1) / 3) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Step 1: Store Name & Subdomain */}
      {step === 1 && (
        <Card className="shadow-lg border-primary/20">
          <CardHeader>
            <div className="flex items-center gap-2 text-primary text-xs font-semibold tracking-wider uppercase mb-1">
              <StoreIcon className="h-4 w-4" />
              <span>Step 1 of 3</span>
            </div>
            <CardTitle className="text-2xl font-bold">Name your store</CardTitle>
            <CardDescription>
              Choose your store brand name and your free platform address. You can connect your own custom domain anytime later.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold">Store Brand Name</label>
              <Input
                placeholder="e.g. Rahim Fashion or Minimalist Leather"
                value={storeName}
                onChange={(e) => handleStoreNameChange(e.target.value)}
                autoFocus
                className="text-base"
              />
              <p className="text-xs text-muted-foreground">The display name shown on your website, emails, and invoices.</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold">Free Platform Web Address</label>
              <div className="flex rounded-md border focus-within:ring-2 focus-within:ring-primary/40 focus-within:border-primary overflow-hidden">
                <input
                  type="text"
                  placeholder="rahim-fashion"
                  value={slug}
                  onChange={(e) => setSlug(formatSlug(e.target.value))}
                  className="flex-1 bg-transparent px-3 py-2 text-sm font-mono outline-none"
                />
                <span className="bg-muted/80 text-muted-foreground px-3 py-2 text-sm font-mono border-l select-none flex items-center">
                  .{PLATFORM_DOMAIN}
                </span>
              </div>

              {/* Real-time Subdomain Feedback */}
              <div className="min-h-[24px] pt-1">
                {isCheckingSlug ? (
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <RefreshCwIcon className="h-3.5 w-3.5 animate-spin" />
                    Checking handle availability...
                  </p>
                ) : slugStatus ? (
                  slugStatus.available ? (
                    <p className="text-xs text-emerald-600 font-medium flex items-center gap-1.5">
                      <CheckCircle2Icon className="h-4 w-4 shrink-0" />
                      <span>
                        <strong className="font-mono">{slugStatus.subdomain}</strong> is available!
                      </span>
                    </p>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs text-destructive font-medium flex items-center gap-1.5">
                        <AlertCircleIcon className="h-4 w-4 shrink-0" />
                        <span>{slugStatus.reason || "This address is not available"}</span>
                      </p>
                      {slugStatus.suggestions && slugStatus.suggestions.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap pt-1">
                          <span className="text-xs text-muted-foreground">Try instead:</span>
                          {slugStatus.suggestions.map((sug) => (
                            <button
                              key={sug}
                              type="button"
                              onClick={() => setSlug(sug)}
                              className="text-xs font-mono bg-muted hover:bg-primary/10 hover:text-primary px-2 py-0.5 rounded border transition-colors"
                            >
                              {sug}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                ) : null}
              </div>
            </div>

            <div className="rounded-lg bg-muted/40 p-3.5 text-xs text-muted-foreground flex items-start gap-2.5">
              <GlobeIcon className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <p>
                <strong>Have your own domain (e.g. rahimfashion.com)?</strong> You will be able to connect it with 1-click in your store admin console once your store is created.
              </p>
            </div>
          </CardContent>
          <CardFooter className="flex justify-between border-t pt-4">
            <Link href="/" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-muted-foreground")}>
              Cancel
            </Link>
            <Button disabled={!canProceedStep1} onClick={() => setStep(2)} className="gap-1.5">
              <span>Continue</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* Step 2: Owner Account */}
      {step === 2 && (
        <Card className="shadow-lg border-primary/20">
          <CardHeader>
            <div className="flex items-center gap-2 text-primary text-xs font-semibold tracking-wider uppercase mb-1">
              <ShieldCheckIcon className="h-4 w-4" />
              <span>Step 2 of 3</span>
            </div>
            <CardTitle className="text-2xl font-bold">Create your merchant account</CardTitle>
            <CardDescription>
              You will use these credentials to log in to your store management console.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold">Your Full Name</label>
              <Input
                placeholder="e.g. Rahim Chowdhury"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold">Email Address</label>
              <Input
                type="email"
                placeholder="owner@yourbrand.com"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Order notifications and customer receipts will be sent from this account.</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold">Password</label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="At least 8 characters"
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">Must be at least 8 characters long.</p>
            </div>
          </CardContent>
          <CardFooter className="flex justify-between border-t pt-4">
            <Button variant="outline" onClick={() => setStep(1)} className="gap-1.5">
              <ArrowLeftIcon className="h-4 w-4" />
              <span>Back</span>
            </Button>
            <Button disabled={!canProceedStep2} onClick={() => setStep(3)} className="gap-1.5">
              <span>Choose Plan</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* Step 3: Plan Selection */}
      {step === 3 && (
        <Card className="shadow-lg border-primary/20">
          <CardHeader>
            <div className="flex items-center gap-2 text-primary text-xs font-semibold tracking-wider uppercase mb-1">
              <CreditCardIcon className="h-4 w-4" />
              <span>Step 3 of 3</span>
            </div>
            <CardTitle className="text-2xl font-bold">Select your plan</CardTitle>
            <CardDescription>
              All plans include a <strong>14-day free trial</strong>. You will not be billed today.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              {PLANS.map((p) => {
                const isSelected = selectedPlan === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedPlan(p.id)}
                    className={cn(
                      "rounded-xl border p-5 cursor-pointer relative flex flex-col justify-between transition-all",
                      isSelected
                        ? "border-primary bg-primary/[0.03] ring-1 ring-primary shadow-md"
                        : "border-border hover:border-primary/40 bg-card",
                    )}
                  >
                    {p.popular && (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-[10px] uppercase font-bold tracking-wider px-3 py-0.5 rounded-full shadow-sm whitespace-nowrap">
                        Popular
                      </span>
                    )}

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-base">{p.name}</h4>
                        <div
                          className={cn(
                            "w-4 h-4 rounded-full border flex items-center justify-center transition-colors",
                            isSelected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/50",
                          )}
                        >
                          {isSelected && <CheckIcon className="h-2.5 w-2.5" />}
                        </div>
                      </div>

                      <div className="pt-1">
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl font-extrabold">৳{p.priceBdt.toLocaleString()}</span>
                          <span className="text-xs text-muted-foreground">/mo</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">or ${p.priceUsd}/month</p>
                      </div>

                      <p className="text-xs text-muted-foreground pt-1 min-h-[32px]">{p.tagline}</p>

                      <ul className="text-xs space-y-2 pt-3 border-t">
                        {p.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2 text-muted-foreground">
                            <CheckIcon className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-5">
                      <span
                        className={cn(
                          "flex w-full items-center justify-center rounded-md py-1.5 px-3 text-xs font-semibold transition-colors",
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : "border border-primary/30 text-primary hover:bg-primary/5",
                        )}
                      >
                        {isSelected ? "Selected" : "Select Plan"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-lg bg-primary/5 border border-primary/20 p-3.5 text-xs text-foreground flex items-center gap-2.5">
              <SparklesIcon className="h-4 w-4 shrink-0 text-primary" />
              <span>
                <strong className="text-primary">14-Day Free Trial included:</strong> Full access to your plan features, automated SSL, and high-speed hosting with zero setup fees.
              </span>
            </div>
          </CardContent>
          <CardFooter className="flex justify-between border-t pt-4">
            <Button variant="outline" onClick={() => setStep(2)} className="gap-1.5">
              <ArrowLeftIcon className="h-4 w-4" />
              <span>Back</span>
            </Button>
            <Button onClick={handleStartCreation} className="gap-2">
              <SparklesIcon className="h-4 w-4" />
              <span>Create Store & Start Free Trial</span>
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* Step 4: Provisioning in Progress */}
      {step === 4 && (
        <Card className="shadow-lg text-center p-8 border-primary/20">
          <CardContent className="space-y-6 pt-4">
            <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-muted animate-pulse" />
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <StoreIcon className="h-6 w-6 animate-bounce" />
              </div>
            </div>

            <div className="space-y-1">
              <CardTitle className="text-2xl font-bold">Building your store...</CardTitle>
              <CardDescription className="text-sm">
                Setting up isolated cloud infrastructure for <strong>{storeName}</strong>
              </CardDescription>
            </div>

            {/* Progress bar */}
            <div className="w-full max-w-md mx-auto space-y-2">
              <div className="w-full bg-muted h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-primary h-full transition-all duration-700 ease-out"
                  style={{ width: `${provisionProgress}%` }}
                />
              </div>
              <p className="text-xs font-mono text-muted-foreground animate-pulse">{provisionStepText}</p>
            </div>

            {provisionError && (
              <Alert variant="destructive" className="max-w-md mx-auto text-left">
                <AlertCircleIcon className="h-4 w-4" />
                <AlertDescription className="text-xs">{provisionError}</AlertDescription>
                <div className="pt-2">
                  <Button size="sm" variant="outline" onClick={() => setStep(3)}>
                    Try again
                  </Button>
                </div>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 5: Success Launchpad */}
      {step === 5 && provisionResult && (
        <Card className="shadow-xl border-primary/30 overflow-hidden">
          <div className="bg-primary p-6 text-primary-foreground text-center">
            <div className="w-12 h-12 rounded-full bg-white/20 mx-auto flex items-center justify-center mb-3">
              <SparklesIcon className="h-6 w-6 text-white" />
            </div>
            <h2 className="text-2xl font-bold">Your Store is Live!</h2>
            <p className="text-white/80 text-sm mt-1">
              Welcome to the platform. <strong>{provisionResult.name}</strong> has been successfully provisioned.
            </p>
          </div>

          <CardContent className="space-y-6 pt-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border p-4 space-y-2 bg-card">
                <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Storefront</span>
                <p className="font-mono text-sm font-semibold truncate text-foreground">{provisionResult.storeUrl}</p>
                <a
                  href={provisionResult.storeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ size: "sm" }), "w-full gap-1.5 text-xs")}
                >
                  <span>Visit Storefront</span>
                  <ExternalLinkIcon className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="rounded-lg border p-4 space-y-2 bg-card">
                <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Merchant Admin</span>
                <p className="font-mono text-sm font-semibold truncate text-foreground">{provisionResult.adminUrl}</p>
                <a
                  href={provisionResult.adminUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ size: "sm", variant: "secondary" }), "w-full gap-1.5 text-xs")}
                >
                  <span>Open Admin Console</span>
                  <ExternalLinkIcon className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            {/* Login Credentials Card */}
            <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
              <h4 className="text-sm font-semibold">Store Owner Credentials</h4>
              <div className="space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between p-2 rounded bg-background border">
                  <div>
                    <span className="text-muted-foreground">Email: </span>
                    <span className="font-semibold">{provisionResult.ownerEmail}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(provisionResult.ownerEmail, "email")}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    {copiedKey === "email" ? <CheckIcon className="h-3.5 w-3.5 text-primary" /> : <CopyIcon className="h-3.5 w-3.5" />}
                  </button>
                </div>

                <div className="flex items-center justify-between p-2 rounded bg-background border">
                  <div>
                    <span className="text-muted-foreground">Admin URL: </span>
                    <span className="font-semibold">{provisionResult.adminUrl}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(provisionResult.adminUrl, "url")}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    {copiedKey === "url" ? <CheckIcon className="h-3.5 w-3.5 text-primary" /> : <CopyIcon className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Next Steps */}
            <div className="space-y-2 pt-2">
              <h4 className="text-sm font-semibold">Next steps to launch:</h4>
              <ul className="text-xs space-y-1.5 text-muted-foreground">
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px]">1</span>
                  <span>Log in to your <strong>Admin Console</strong> with your email and password.</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px]">2</span>
                  <span>Add your first products in <strong>Catalog → Products</strong>.</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px]">3</span>
                  <span>Connect your custom domain (e.g. yourstore.com) under <strong>Settings → Domains</strong>.</span>
                </li>
              </ul>
            </div>
          </CardContent>

          <CardFooter className="border-t pt-4 flex justify-end">
            <a href={provisionResult.adminUrl} className={cn(buttonVariants({ size: "default" }), "gap-2")}>
              <span>Go to Admin Dashboard</span>
              <ArrowRightIcon className="h-4 w-4" />
            </a>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
