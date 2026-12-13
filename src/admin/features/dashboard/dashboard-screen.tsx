"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRightIcon, SearchIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "../../components/can";
import { visibleNav } from "../../components/console-shell";

type FeatureMeta = {
  description: string;
  keywords: string[];
};

const FEATURE_META: Record<string, FeatureMeta> = {
  "/admin/orders": {
    description: "Manage orders, fulfillment & invoices",
    keywords: ["order", "purchase", "sale", "checkout", "invoice", "shipment", "tracking", "fulfillment"],
  },
  "/admin/customers": {
    description: "Customer profiles & order history",
    keywords: ["client", "buyer", "shopper", "user", "profile", "crm", "contact"],
  },
  "/admin/segments": {
    description: "Dynamic customer groups & cohorts",
    keywords: ["audience", "cohort", "group", "filter", "target", "vip"],
  },
  "/admin/returns": {
    description: "Return requests & refunds",
    keywords: ["refund", "rma", "exchange", "cancel", "money back"],
  },
  "/admin/issue-reports": {
    description: "Shopper-reported bugs & issues",
    keywords: ["bug", "complaint", "ticket", "support", "problem", "error", "help", "report"],
  },
  "/admin/reports": {
    description: "Sales, revenue & performance reports",
    keywords: ["analytics", "revenue", "stats", "metrics", "chart", "export", "sales"],
  },
  "/admin/reports/activity": {
    description: "Product views & bag activity",
    keywords: ["views", "clicks", "trending", "popular", "conversion", "cart", "analytics"],
  },
  "/admin/products": {
    description: "Catalog items, variants & card styles",
    keywords: ["item", "sku", "catalog", "variant", "card style", "add to bag", "quick add", "merchandise"],
  },
  "/admin/categories": {
    description: "Product category hierarchy",
    keywords: ["department", "taxonomy", "group", "folder", "navigation"],
  },
  "/admin/collections": {
    description: "Curated product collections",
    keywords: ["bundle", "lookbook", "featured", "seasonal", "set"],
  },
  "/admin/attributes": {
    description: "Material, size & custom specs",
    keywords: ["spec", "filter", "material", "color", "size", "facet", "tag"],
  },
  "/admin/inventory": {
    description: "Stock levels & warehouses",
    keywords: ["stock", "warehouse", "quantity", "count", "out of stock", "supply"],
  },
  "/admin/reviews": {
    description: "Customer reviews & Q&A moderation",
    keywords: ["rating", "star", "comment", "feedback", "question", "answer", "moderate"],
  },
  "/admin/data": {
    description: "Bulk CSV import & export",
    keywords: ["csv", "excel", "spreadsheet", "upload", "download", "backup", "migrate"],
  },
  "/admin/promotions": {
    description: "Coupons, discounts & promo codes",
    keywords: ["coupon", "discount", "voucher", "offer", "sale", "promo", "code", "deal"],
  },
  "/admin/newsletter": {
    description: "Email subscribers & campaigns",
    keywords: ["email", "subscriber", "mailing list", "campaign", "digest"],
  },
  "/admin/affiliates": {
    description: "Partner & referral tiers",
    keywords: ["referral", "partner", "commission", "influencer", "ambassador"],
  },
  "/admin/affiliates/fraud": {
    description: "Suspicious referral review",
    keywords: ["spam", "abuse", "fake", "security", "suspicious", "fraud"],
  },
  "/admin/affiliates/payouts": {
    description: "Partner payout batches",
    keywords: ["withdraw", "bank", "bkash", "settlement", "payment", "commission", "payout"],
  },
  "/admin/affiliates/assets": {
    description: "Banners & promo media for partners",
    keywords: ["banner", "creative", "media", "download", "kit", "marketing"],
  },
  "/admin/pages": {
    description: "Visual page builder, Privacy & Terms",
    keywords: ["landing", "builder", "cms", "privacy", "terms", "policy", "layout", "section", "columns", "about"],
  },
  "/admin/blog": {
    description: "Articles & AI blog writer",
    keywords: ["article", "post", "news", "journal", "story", "seo", "ai"],
  },
  "/admin/theme": {
    description: "Storefront colors, fonts & tokens",
    keywords: ["color", "palette", "font", "typography", "dark mode", "css", "branding", "look", "style"],
  },
  "/admin/translations": {
    description: "Bangla & English content translations",
    keywords: ["bangla", "bn", "english", "language", "locale", "i18n", "localize", "translate"],
  },
  "/admin/menus": {
    description: "Navbar, footer & navigation styles",
    keywords: ["navbar", "header", "footer", "navigation", "links", "dropdown", "menu", "color"],
  },
  "/admin/redirects": {
    description: "URL 301/302 redirects",
    keywords: ["url", "301", "seo", "forwarding", "broken link"],
  },
  "/admin/notifications": {
    description: "Email & order notification templates",
    keywords: ["email template", "sms", "alert", "receipt", "confirmation", "smtp"],
  },
  "/admin/settings": {
    description: "Store info, announcement bar & defaults",
    keywords: ["config", "announcement", "banner", "logo", "currency", "email", "general", "store"],
  },
  "/admin/domains": {
    description: "Subdomains, custom domains & SSL",
    keywords: ["dns", "ssl", "cname", "txt", "custom domain", "url", "https", "cloudflare"],
  },
  "/admin/shipping": {
    description: "Delivery zones & shipping rates",
    keywords: ["delivery", "courier", "rate", "fee", "zone", "dhaka", "nationwide"],
  },
  "/admin/tax": {
    description: "VAT & regional tax rules",
    keywords: ["vat", "gst", "duty", "rate", "percentage"],
  },
  "/admin/payments": {
    description: "bKash, Nagad, cards & COD",
    keywords: ["bkash", "nagad", "card", "visa", "cod", "cash on delivery", "gateway", "checkout"],
  },
  "/admin/flags": {
    description: "Feature toggles & rollouts",
    keywords: ["toggle", "switch", "beta", "rollout", "experiment"],
  },
  "/admin/workflows": {
    description: "Automated rules & triggers",
    keywords: ["automation", "rule", "trigger", "action", "event"],
  },
  "/admin/webhooks": {
    description: "Outbound event webhooks",
    keywords: ["api", "event", "callback", "http", "endpoint"],
  },
  "/admin/api-keys": {
    description: "Developer REST API keys",
    keywords: ["token", "secret", "developer", "rest", "integration", "key"],
  },
  "/admin/jobs": {
    description: "Background queue & scheduled jobs",
    keywords: ["queue", "worker", "cron", "background", "retry"],
  },
  "/admin/integrations": {
    description: "AI keys (Gemini/TokenHarbor) & health",
    keywords: ["ai", "gemini", "tokenharbor", "cloudinary", "smtp", "status", "health"],
  },
  "/admin/feature-requests": {
    description: "Suggest new Voryntis features",
    keywords: ["idea", "suggestion", "roadmap", "feedback", "request", "wishlist", "feature"],
  },
  "/admin/staff": {
    description: "Team members & 2FA status",
    keywords: ["team", "user", "member", "invite", "account", "mfa", "2fa"],
  },
  "/admin/roles": {
    description: "Role permissions & access control",
    keywords: ["rbac", "permission", "access", "security", "admin", "owner"],
  },
  "/admin/audit": {
    description: "Admin activity & security log",
    keywords: ["history", "log", "security", "tracking", "changes"],
  },
};

export function DashboardScreen() {
  const me = useMe();
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement)?.tagName)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const navGroups = useMemo(() => {
    if (!me.data) return [];
    return visibleNav(me.data.permissions)
      .map((group) => ({
        ...group,
        items: group.items.filter((i) => i.href !== "/admin"),
      }))
      .filter((group) => group.items.length > 0);
  }, [me.data]);

  const tokens = useMemo(() => query.trim().toLowerCase().split(/\s+/).filter(Boolean), [query]);

  const filteredGroups = useMemo(() => {
    if (!tokens.length) return navGroups;
    return navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          const meta = FEATURE_META[item.href];
          const haystack = [item.label, group.heading, meta?.description ?? "", ...(meta?.keywords ?? [])]
            .join(" ")
            .toLowerCase();
          return tokens.every((t) => haystack.includes(t));
        }),
      }))
      .filter((group) => group.items.length > 0);
  }, [navGroups, tokens]);

  const totalMatches = filteredGroups.reduce((sum, g) => sum + g.items.length, 0);

  if (!me.data) return <Skeleton className="h-48 w-full" />;

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col gap-4 border-b pb-5 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <p className="font-mono text-xs tracking-[0.2em] text-muted-foreground uppercase">Signed in</p>
          <h1 className="text-2xl font-medium tracking-tight">Hello, {me.data.name ?? me.data.email}</h1>
          <p className="text-sm text-muted-foreground">
            {me.data.roles.join(", ")} · two-step verification {me.data.mfaEnabled ? "on" : "off"}
          </p>
        </div>

        <div className="relative w-full md:w-96">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search features (e.g. "discount", "navbar", "bkash")…'
            aria-label="Search admin features"
            className="pr-14 pl-9"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <XIcon className="size-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
              /
            </kbd>
          )}
        </div>
      </div>

      {tokens.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {totalMatches} {totalMatches === 1 ? "feature" : "features"} matching &ldquo;{query.trim()}&rdquo;
        </p>
      )}

      {filteredGroups.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border bg-card py-12 text-center">
          <p className="text-sm font-medium">No features match &ldquo;{query.trim()}&rdquo;</p>
          <p className="text-xs text-muted-foreground">
            Try keywords like &ldquo;coupon&rdquo;, &ldquo;navbar&rdquo;, &ldquo;stock&rdquo;, &ldquo;ssl&rdquo;, or
            &ldquo;bug&rdquo;.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={() => setQuery("")}>
            Clear search
          </Button>
        </div>
      ) : (
        <div className="space-y-7">
          {filteredGroups.map((group) => (
            <section key={group.heading} className="space-y-3">
              <h2 className="font-mono text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                {group.heading}
              </h2>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                {group.items.map(({ href, label, icon: Icon }) => {
                  const meta = FEATURE_META[href];
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        className="group flex h-full items-start justify-between gap-3 rounded-lg border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-accent/40"
                      >
                        <div className="min-w-0 space-y-1">
                          <span className="flex items-center gap-2 text-sm font-medium">
                            <Icon className="size-4 shrink-0 text-primary" aria-hidden />
                            <span className="truncate">{label}</span>
                          </span>
                          {meta?.description && (
                            <p className="line-clamp-2 text-xs leading-snug text-muted-foreground">
                              {meta.description}
                            </p>
                          )}
                        </div>
                        <ArrowUpRightIcon
                          className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
