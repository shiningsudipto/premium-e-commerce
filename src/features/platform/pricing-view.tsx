"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, CheckIcon, HelpCircleIcon, SparklesIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "cn";

const PLATFORM_DOMAIN = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN ?? "premiumecom.shop";
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

const DEFAULT_PLANS = [
  {
    id: "starter",
    name: "Starter",
    tagline: "Essential tools to launch your boutique store",
    popular: false,
    monthlyBdt: 1990,
    annualBdt: 1590,
    monthlyUsd: 19,
    annualUsd: 15,
    features: [
      "1 Market & 1 Channel",
      "Up to 50 Products & Variants",
      `Free Subdomain (*.${PLATFORM_DOMAIN})`,
      "Cash on Delivery",
      "Automated Order Notifications",
      "Standard SSL Certificate",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    tagline: "Everything you need to scale revenue and build a brand",
    popular: true,
    monthlyBdt: 4990,
    annualBdt: 3990,
    monthlyUsd: 49,
    annualUsd: 39,
    features: [
      "Connect Custom Domains (yourbrand.com)",
      "Up to 100 Products & Collections",
      "bKash, Nagad & Cards Support",
      "Bilingual Storefront (English & Bangla)",
      "Promotions, Vouchers & Affiliates",
      "Abandoned Cart Recovery",
      "Dedicated Database Capacity",
      "Priority Customer Support",
    ],
  },
  {
    id: "pro",
    name: "Enterprise Pro",
    tagline: "Unrestricted power for high-volume merchants and wholesalers",
    popular: false,
    monthlyBdt: 9990,
    annualBdt: 7990,
    monthlyUsd: 99,
    annualUsd: 79,
    features: [
      "Everything in Growth",
      "Multiple International Markets & Currencies",
      "Wholesale & B2B Tiered Price Lists",
      "Custom ERP Webhooks & API Keys",
      "Dedicated Cloud Containers",
      "99.9% Uptime SLA & Dedicated Manager",
    ],
  },
];

export function PricingView() {
  const [isAnnual, setIsAnnual] = useState(false);
  const [currency, setCurrency] = useState<"bdt" | "usd">("bdt");
  const [plans, setPlans] = useState(DEFAULT_PLANS);

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/v1/platform/plans`)
      .then((r) => (r.ok ? r.json() : null))
      .then((rows: Array<{ id: string; name: string; tagline: string; priceBdt: number; priceUsd: number; popular: boolean; features: string[] }> | null) => {
        if (!active || !Array.isArray(rows) || !rows.length) return;
        setPlans(
          rows.map((p) => ({
            id: p.id,
            name: p.name,
            tagline: p.tagline,
            popular: !!p.popular,
            monthlyBdt: p.priceBdt,
            annualBdt: Math.round(p.priceBdt * 0.8),
            monthlyUsd: p.priceUsd,
            annualUsd: Math.round(p.priceUsd * 0.8),
            features: p.features,
          })),
        );
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 space-y-16">
      {/* Header */}
      <div className="text-center space-y-4 max-w-2xl mx-auto">
        <Badge variant="outline" className="px-3 py-1 text-xs gap-1.5 border-primary/30 text-primary">
          <SparklesIcon className="h-3.5 w-3.5" />
          <span>Turnkey Hosted E-Commerce Platform</span>
        </Badge>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
          Simple, Transparent Pricing for Growing Brands
        </h1>
        <p className="text-muted-foreground text-sm sm:text-base">
          Every store runs in an isolated, high-performance container with automated hosting, free SSL, and turnkey domain setup.
        </p>

        {/* Controls: Billing Cycle & Currency */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          {/* Annual Toggle */}
          <div className="inline-flex items-center rounded-lg border bg-muted p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setIsAnnual(false)}
              className={cn("rounded-md px-3 py-1.5 transition-all", !isAnnual ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
            >
              Monthly billing
            </button>
            <button
              type="button"
              onClick={() => setIsAnnual(true)}
              className={cn("rounded-md px-3 py-1.5 transition-all flex items-center gap-1.5", isAnnual ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
            >
              <span>Yearly billing</span>
              <span className="bg-primary/10 text-primary font-bold text-[10px] px-1.5 py-0.5 rounded">
                Save 20%
              </span>
            </button>
          </div>

          {/* Currency Toggle */}
          <div className="inline-flex items-center rounded-lg border bg-muted p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setCurrency("bdt")}
              className={cn("rounded-md px-2.5 py-1.5 transition-all", currency === "bdt" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground")}
            >
              BDT (৳)
            </button>
            <button
              type="button"
              onClick={() => setCurrency("usd")}
              className={cn("rounded-md px-2.5 py-1.5 transition-all", currency === "usd" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground")}
            >
              USD ($)
            </button>
          </div>
        </div>
      </div>

      {/* Plan Cards */}
      <div className="grid gap-6 md:grid-cols-3 items-stretch">
        {plans.map((p) => {
          const price = currency === "bdt"
            ? (isAnnual ? p.annualBdt : p.monthlyBdt)
            : (isAnnual ? p.annualUsd : p.monthlyUsd);
          const symbol = currency === "bdt" ? "৳" : "$";

          return (
            <Card
              key={p.id}
              className={cn(
                "overflow-visible flex flex-col justify-between relative transition-all duration-200",
                p.popular ? "border-primary shadow-xl ring-2 ring-primary/20 bg-card" : "bg-card/60 hover:border-primary/40",
              )}
            >
              {p.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                  <span className="inline-flex items-center whitespace-nowrap bg-primary text-primary-foreground text-[11px] font-bold uppercase tracking-wider px-3.5 py-1 rounded-full shadow-sm">
                    Most Popular
                  </span>
                </div>
              )}

              <CardHeader className="pt-8">
                <CardTitle className="text-xl font-bold">{p.name}</CardTitle>
                <CardDescription className="text-xs min-h-[32px] pt-1">{p.tagline}</CardDescription>

                <div className="pt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold">{symbol}{price.toLocaleString()}</span>
                  <span className="text-xs text-muted-foreground">/month</span>
                </div>
                {isAnnual && (
                  <p className="text-[11px] text-primary font-medium">Billed annually (2 months free)</p>
                )}
              </CardHeader>

              <CardContent className="space-y-4 flex-1">
                <div className="border-t pt-4">
                  <p className="text-xs font-semibold text-foreground uppercase tracking-wider mb-2">What is included:</p>
                  <ul className="space-y-2 text-xs">
                    {p.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2 text-muted-foreground">
                        <CheckIcon className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>

              <CardFooter className="pt-4 border-t">
                <Link
                  href={`/signup?plan=${p.id}`}
                  className={cn(
                    buttonVariants({ variant: p.popular ? "default" : "outline", size: "default" }),
                    "w-full gap-2 font-semibold",
                    !p.popular && "border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground",
                  )}
                >
                  <span>Start 14-Day Free Trial</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {/* Feature Comparison Table */}
      <div className="space-y-6 pt-8">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-bold">Plan Comparison</h2>
          <p className="text-xs text-muted-foreground">Detailed breakdown of platform capabilities per plan</p>
        </div>

        <div className="rounded-lg border overflow-x-auto bg-card">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/50 border-b">
              <tr>
                <th className="p-3 font-semibold">Features</th>
                <th className="p-3 font-semibold text-center w-28">Starter</th>
                <th className="p-3 font-semibold text-center w-28 text-primary">Growth</th>
                <th className="p-3 font-semibold text-center w-28">Pro</th>
              </tr>
            </thead>
            <tbody className="divide-y text-muted-foreground">
              <tr>
                <td className="p-3 font-medium text-foreground">Turnkey Isolated Hosting</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-foreground">Free Platform Subdomain (*.{PLATFORM_DOMAIN})</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-foreground">Custom Domain Connection (e.g. store.com)</td>
                <td className="p-3 text-center text-muted-foreground/40">—</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-foreground">Automated On-Demand SSL Certificates</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-foreground">Product Catalog Limit</td>
                <td className="p-3 text-center">50</td>
                <td className="p-3 text-center font-semibold text-foreground">100</td>
                <td className="p-3 text-center font-semibold text-foreground">Unlimited</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-foreground">Cash on Delivery (COD)</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-foreground">bKash, Nagad &amp; Cards Support</td>
                <td className="p-3 text-center text-muted-foreground/40">—</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-foreground">Bilingual English &amp; Bangla Support</td>
                <td className="p-3 text-center text-muted-foreground/40">—</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-foreground">Affiliate &amp; Referral Engine</td>
                <td className="p-3 text-center text-muted-foreground/40">—</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
              </tr>
              <tr>
                <td className="p-3 font-medium text-foreground">Wholesale &amp; Multi-Currency B2B</td>
                <td className="p-3 text-center text-muted-foreground/40">—</td>
                <td className="p-3 text-center text-muted-foreground/40">—</td>
                <td className="p-3 text-center text-primary font-bold">✓</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <div className="space-y-6 pt-4 max-w-3xl mx-auto">
        <h2 className="text-2xl font-bold text-center">Frequently Asked Questions</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader className="p-4">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <HelpCircleIcon className="h-4 w-4 text-primary shrink-0" />
                How fast is store provisioning?
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
              Your store is provisioned in approximately 60 seconds. Our platform automatically sets up your database, applies all schema tables, and provisions your free subdomain with automatic SSL.
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-4">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <HelpCircleIcon className="h-4 w-4 text-primary shrink-0" />
                Can I connect a domain I already own?
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
              Yes! On the Growth and Pro plans, you can connect your existing domain (like <code>mybrand.com</code>) by simply adding a CNAME or A record at your registrar.
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-4">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <HelpCircleIcon className="h-4 w-4 text-primary shrink-0" />
                Do I need to manage servers or databases?
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
              No. We handle container orchestration, database persistence, automated SSL certification, and background workers so you can focus entirely on selling products.
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-4">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <HelpCircleIcon className="h-4 w-4 text-primary shrink-0" />
                Is there a free trial?
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
              Yes, all new stores come with a 14-day free trial. You can test all features, upload products, and set up your brand without entering credit card details.
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
