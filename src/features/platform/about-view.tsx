"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { VoryntisLogo } from "../../components/brand/voryntis-logo";

const METRICS = [
  {
    value: "~60s",
    label: "Instant store provisioning with SSL",
    tinted: true,
    accentValue: true,
  },
  {
    value: "14 Days",
    label: "Free trial in BDT or USD",
    tinted: false,
    accentValue: false,
  },
  {
    value: "EN / BN",
    label: "Bilingual storefront & translations",
    tinted: false,
    accentValue: false,
  },
  {
    value: "15+",
    label: "Design-ready CMS block types",
    tinted: true,
    accentValue: true,
  },
];

const TIERS = [
  {
    id: "starter",
    name: "Starter",
    price: "৳1,990",
    popular: false,
    description: (
      <>
        50 products · 10 blogs · Cash on Delivery (COD) · Free{" "}
        <span className="font-mono text-xs">*.premiumecom.shop</span> subdomain.
      </>
    ),
    ctaLabel: "Start Starter Trial",
    href: "/signup?plan=starter",
  },
  {
    id: "growth",
    name: "Growth",
    price: "৳4,990",
    popular: true,
    description:
      "100 products · 50 blogs · Custom domain · bKash, Nagad & Cards · Bilingual EN/BN · Affiliates.",
    ctaLabel: "Start Growth Trial",
    href: "/signup?plan=growth",
  },
  {
    id: "pro",
    name: "Enterprise Pro",
    price: "৳9,990",
    popular: false,
    description:
      "Unlimited products & blogs · Multi-currency markets · B2B wholesale · ERP webhooks & REST API keys.",
    ctaLabel: "Start Enterprise Trial",
    href: "/signup?plan=pro",
  },
];

export function AboutView() {
  const [email, setEmail] = useState("");
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null);

  function handleSubscribe(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setSubscribedEmail(trimmed);
    setEmail("");
  }

  return (
    <div className="flex flex-col bg-background text-foreground font-body antialiased">
      {/* Section 1: Hero Introduction (Split Layout) */}
      <section id="about-hero" className="w-full border-b border-border">
        <div className="pt-container py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            <div className="lg:col-span-6 flex flex-col items-start gap-6">
              <span className="text-xs font-semibold uppercase text-primary tracking-widest">
                VORYNTIS · PREMIUMECOM.SHOP
              </span>
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight tracking-tight text-foreground text-balance">
                Turnkey luxury commerce, launched in 60 seconds.
              </h1>
              <p className="text-base sm:text-lg leading-relaxed text-muted-foreground max-w-prose text-pretty">
                Voryntis is a multi-tenant SaaS commerce infrastructure built for modern brands. Launch an isolated storefront with automated SSL, visual page building, bilingual English &amp; Bangla support, and native Bangladesh &amp; global payments.
              </p>
              <div className="flex flex-wrap items-center gap-5 pt-2">
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center px-6 py-3 rounded-md bg-primary text-primary-foreground text-sm font-semibold transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  Start 14-Day Free Trial
                </Link>
                <a
                  href="#platform-capabilities"
                  className="text-sm font-semibold text-primary hover:opacity-80 transition-opacity"
                >
                  Explore Capabilities →
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 w-full overflow-hidden rounded-xl border border-border bg-secondary/40 aspect-[16/9]">
              <img
                src="/images/about-saas-banner.jpg"
                alt="Voryntis multi-tenant SaaS platform banner showing storefront builder, mobile preview, analytics, and bilingual support"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Platform Architecture & Philosophy */}
      <section id="our-philosophy" className="w-full bg-accent text-accent-foreground border-b border-border">
        <div className="pt-container py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <span className="text-xs font-semibold uppercase text-secondary tracking-widest">
                  PLATFORM ARCHITECTURE
                </span>
                <h2 className="font-heading text-3xl lg:text-4xl font-semibold leading-tight tracking-tight text-accent-foreground text-balance">
                  Isolated storefronts, zero engineering overhead.
                </h2>
              </div>
              <div className="flex flex-col gap-4 max-w-prose">
                <p className="text-base leading-relaxed text-accent-foreground/90 text-pretty">
                  Every merchant on <strong className="font-semibold text-accent-foreground">premiumecom.shop</strong> receives an isolated storefront in ~60 seconds with a free{" "}
                  <span className="font-mono text-xs text-accent-foreground">*.premiumecom.shop</span> subdomain and automated SSL. Connect custom domains (
                  <span className="font-mono text-xs text-accent-foreground">yourbrand.com</span>) with automated DNS (
                  <span className="font-mono text-xs text-accent-foreground">CNAME</span>/<span className="font-mono text-xs text-accent-foreground">A</span> +{" "}
                  <span className="font-mono text-xs text-accent-foreground">TXT</span>) verification, on-demand SSL, and automatic{" "}
                  <span className="font-mono text-xs text-accent-foreground">301</span> redirects.
                </p>
                <p className="text-base leading-relaxed text-accent-foreground/90 text-pretty">
                  From live theme customization and AI-assisted blogging to Bangladesh &amp; global payment gateways, every tool is built natively into one cohesive admin console.
                </p>
              </div>
            </div>

            <aside className="lg:col-span-5 grid grid-cols-2 gap-4">
              {METRICS.map((metric) => (
                <div
                  key={metric.value}
                  className={`${
                    metric.tinted ? "bg-secondary text-foreground" : "bg-card text-card-foreground"
                  } border border-border rounded-xl p-6 flex flex-col gap-1.5`}
                >
                  <span
                    className={`font-heading text-2xl sm:text-3xl font-semibold tabular-nums ${
                      metric.accentValue ? "text-primary" : "text-foreground"
                    }`}
                  >
                    {metric.value}
                  </span>
                  <span className="text-sm text-muted-foreground">{metric.label}</span>
                </div>
              ))}
            </aside>
          </div>
        </div>
      </section>

      {/* Section 2b: Our Brand, Name & Meaning */}
      <section id="our-brand" className="w-full bg-secondary/25 border-b border-border">
        <div className="pt-container py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="inline-flex w-fit rounded-xl border border-border bg-card px-5 py-3.5 shadow-2xs">
                <VoryntisLogo size="md" showTagline />
              </div>
              <span className="text-xs font-semibold uppercase text-primary tracking-widest">
                BRAND IDENTITY &amp; MEANING
              </span>
              <h2 className="font-heading text-3xl lg:text-4xl font-semibold leading-tight tracking-tight text-foreground text-balance">
                Voryntis — The Future of Commerce Infrastructure.
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground text-pretty">
                <strong className="font-semibold text-foreground">The next evolution of commerce.</strong> Voryntis is a
                unified digital commerce infrastructure that empowers businesses to launch, manage, and scale their
                online stores with independence and simplicity.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                {["Innovation", "Scalability", "Independence", "Intelligence", "Simplicity"].map((value) => (
                  <span
                    key={value}
                    className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-foreground"
                  >
                    {value}
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <article className="flex flex-col gap-3 rounded-xl border border-border bg-card p-7">
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-primary">
                  01 · VORY
                </span>
                <h3 className="font-heading text-2xl font-semibold text-foreground">Forward Movement</h3>
                <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                  <strong className="font-semibold text-foreground">Vory</strong> evokes forward movement, velocity, and
                  continuous evolution—built for merchants who launch fast and scale without friction.
                </p>
              </article>

              <article className="flex flex-col gap-3 rounded-xl border border-border bg-card p-7">
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-primary">
                  02 · NTIS
                </span>
                <h3 className="font-heading text-2xl font-semibold text-foreground">Technical Precision</h3>
                <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                  <strong className="font-semibold text-foreground">ntis</strong> gives the name a distinctive,
                  sophisticated technology-company character—reflecting reliable multi-tenant architecture underneath.
                </p>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Built-In Platform Capabilities (5 Modular Pillars) */}
      <section id="platform-capabilities" className="w-full border-b border-border">
        <div className="pt-container py-16 lg:py-24 flex flex-col gap-10">
          <div className="flex flex-col gap-2 max-w-2xl">
            <span className="text-xs font-semibold uppercase text-primary tracking-widest">
              BUILT-IN CAPABILITIES
            </span>
            <h2 className="font-heading text-3xl lg:text-4xl font-semibold leading-tight tracking-tight text-foreground">
              Everything Required to Launch &amp; Scale
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {/* Pillar 1 */}
            <article className="flex flex-col h-full bg-card border border-border rounded-xl p-7 gap-4">
              <span className="text-xs font-semibold uppercase text-primary tabular-nums tracking-wider">
                01 · STOREFRONT &amp; DOMAINS
              </span>
              <h3 className="font-heading text-xl font-semibold text-foreground">
                Turnkey Multi-Tenant Domains
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                Instant isolated stores on free <span className="font-mono text-xs text-foreground">*.premiumecom.shop</span> subdomains, custom domain DNS (
                <span className="font-mono text-xs text-foreground">CNAME</span>/<span className="font-mono text-xs text-foreground">A</span> +{" "}
                <span className="font-mono text-xs text-foreground">TXT</span>) verification, on-demand SSL, and automatic{" "}
                <span className="font-mono text-xs text-foreground">301</span> redirects.
              </p>
            </article>

            {/* Pillar 2 */}
            <article className="flex flex-col h-full bg-card border border-border rounded-xl p-7 gap-4">
              <span className="text-xs font-semibold uppercase text-primary tabular-nums tracking-wider">
                02 · PAGE BUILDER &amp; CMS
              </span>
              <h3 className="font-heading text-xl font-semibold text-foreground">
                Visual Builder &amp; Theme Studio
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                Real-time iframe preview across mobile, tablet, and desktop with draft/publish/schedule states, Global Sections, 15+ blocks (Hero, Product &amp; Blog Grids, Tabs, Accordion, Countdown, Before/After), live light/dark Theme Editor, AI blog generation, and English &amp; Bangla localization.
              </p>
            </article>

            {/* Pillar 3 */}
            <article className="flex flex-col h-full bg-card border border-border rounded-xl p-7 gap-4">
              <span className="text-xs font-semibold uppercase text-primary tabular-nums tracking-wider">
                03 · COMMERCE &amp; PAYMENTS
              </span>
              <h3 className="font-heading text-xl font-semibold text-foreground">
                Catalog, Orders &amp; Gateways
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                Manage variants, collections, multi-currency price lists, reviews &amp; Q&amp;A, CSV import/export, and returns. Native support for{" "}
                <strong className="font-semibold text-foreground">Cash on Delivery (COD)</strong>,{" "}
                <strong className="font-semibold text-foreground">bKash</strong>,{" "}
                <strong className="font-semibold text-foreground">Nagad</strong>, cards, shipping zones, tax rules, and B2B wholesale.
              </p>
            </article>

            {/* Pillar 4 */}
            <article className="flex flex-col h-full bg-card border border-border rounded-xl p-7 gap-4">
              <span className="text-xs font-semibold uppercase text-primary tabular-nums tracking-wider">
                04 · GROWTH &amp; DEVELOPER
              </span>
              <h3 className="font-heading text-xl font-semibold text-foreground">
                Affiliates, Retention &amp; APIs
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                Built-in affiliate &amp; friend-referral tiers with fraud review and payout batches, coupons, abandoned cart recovery, sales analytics, background jobs, workflow automation, webhooks, REST API keys, feature flags, and full audit logging.
              </p>
            </article>

            {/* Pillar 5 */}
            <article className="flex flex-col h-full bg-secondary/45 border border-border rounded-xl p-7 gap-4 md:col-span-2 lg:col-span-2">
              <span className="text-xs font-semibold uppercase text-primary tabular-nums tracking-wider">
                05 · SECURITY &amp; ADMIN CONTROL
              </span>
              <h3 className="font-heading text-xl font-semibold text-foreground">
                Role-Based Store Admin &amp; Super Admin Console
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-1">
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-foreground">
                    Store Admin (<span className="font-mono text-xs">/admin</span>)
                  </span>
                  <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                    Granular role-based access control for Owner, Admin, Catalog Manager, and Content Editor roles, protected by optional TOTP MFA.
                  </p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-foreground">
                    Super Admin (<span className="font-mono text-xs">/super-admin</span>)
                  </span>
                  <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                    Isolated platform console to provision new merchants, customize plans, suspend/activate stores, control product &amp; blog upload quotas, and manage owner credentials.
                  </p>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Section 4: Subscription Tiers */}
      <section id="subscription-tiers" className="w-full">
        <div className="pt-container py-16 lg:py-24 flex flex-col gap-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase text-primary tracking-widest">
                TRANSPARENT PRICING
              </span>
              <h2 className="font-heading text-3xl lg:text-4xl font-semibold leading-tight tracking-tight text-foreground">
                Subscription Tiers
              </h2>
            </div>
            <p className="text-sm text-muted-foreground text-balance">
              Monthly or annual billing in BDT or USD · 14-day free trial
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
            {TIERS.map((tier) => (
              <article
                key={tier.id}
                className={
                  tier.popular
                    ? "flex flex-col justify-between bg-primary text-primary-foreground rounded-xl p-8 gap-6 shadow-md"
                    : "flex flex-col justify-between bg-card border border-border rounded-xl p-8 gap-6"
                }
              >
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold uppercase tracking-wider ${
                        tier.popular ? "text-secondary" : "text-primary"
                      }`}
                    >
                      {tier.name}
                    </span>
                    {tier.popular ? (
                      <span className="px-2.5 py-0.5 rounded bg-primary-foreground/15 text-xs font-semibold uppercase text-secondary tracking-wider">
                        Popular
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span
                      className={`font-heading text-3xl lg:text-4xl font-semibold tabular-nums ${
                        tier.popular ? "text-primary-foreground" : "text-foreground"
                      }`}
                    >
                      {tier.price}
                    </span>
                    <span
                      className={`text-sm ${
                        tier.popular ? "text-secondary/90" : "text-muted-foreground"
                      }`}
                    >
                      /mo
                    </span>
                  </div>
                  <p
                    className={`text-sm leading-relaxed ${
                      tier.popular ? "text-secondary/90" : "text-muted-foreground"
                    }`}
                  >
                    {tier.description}
                  </p>
                </div>

                <Link
                  href={tier.href}
                  className={
                    tier.popular
                      ? "w-full inline-flex items-center justify-center px-5 py-2.5 rounded-md bg-background text-foreground text-sm font-semibold transition-colors hover:bg-secondary"
                      : "w-full inline-flex items-center justify-center px-5 py-2.5 rounded-md border border-border bg-card text-foreground text-sm font-semibold transition-colors hover:border-primary hover:text-primary"
                  }
                >
                  {tier.ctaLabel}
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Closing Call-to-Action & Newsletter Band */}
      <section id="workshop-letter" className="w-full bg-secondary/45 border-t border-border">
        <div className="pt-container py-16 lg:py-24 flex flex-col items-center text-center gap-6">
          <div className="flex flex-col items-center gap-3 max-w-xl">
            <span className="text-xs font-semibold uppercase text-primary tracking-widest">
              LAUNCH ON PREMIUMECOM.SHOP
            </span>
            <h2 className="font-heading text-3xl lg:text-4xl font-semibold leading-tight tracking-tight text-foreground">
              Build Your Flagship Storefront Today
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground text-pretty">
              Receive platform release notes, commerce guides, and onboarding updates—or launch your 14-day free trial immediately.
            </p>
          </div>

          <form
            onSubmit={handleSubscribe}
            className="w-full max-w-md flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2"
          >
            <label htmlFor="workshop-email" className="sr-only">
              Email address
            </label>
            <input
              id="workshop-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your work email"
              className="flex-1 px-4 py-3 rounded-md border border-border bg-card text-foreground placeholder:text-muted-foreground text-sm focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center px-6 py-3 rounded-md bg-primary text-primary-foreground text-sm font-semibold transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background whitespace-nowrap"
            >
              Subscribe
            </button>
          </form>

          {subscribedEmail ? (
            <p className="text-sm font-medium text-primary" role="status">
              Thank you—{subscribedEmail} has been added to Voryntis updates.
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-center gap-6 pt-2">
            <a
              href="#subscription-tiers"
              className="text-sm font-semibold text-primary hover:opacity-80 transition-opacity"
            >
              Compare Subscription Tiers →
            </a>
            <Link
              href="/pricing"
              className="text-sm font-semibold text-foreground hover:text-primary transition-colors"
            >
              Full Pricing Details →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
