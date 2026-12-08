import Link from "next/link";
import { Fragment, Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { siteContent } from "../../content";
import { languageName, marketLanguages } from "../../i18n/languages";
import { getMenu } from "../../lib/catalog";
import { href } from "../../lib/links";
import type { MarketRef } from "../../lib/market";
import type { StoreConfig } from "../../lib/store-data";
import { SearchDialog } from "../../features/search/search-dialog";
import { Logo } from "../storefront/primitives";
import { AccountButton, AccountButtonFallback, BagButton, BagButtonFallback } from "./header-actions";
import { HeaderBar } from "./header-bar";
import { isHeaderVariant, type HeaderVariant } from "./header-variants";
import { HeaderInlineSearch } from "./inline-search";
import { LanguageSwitcher } from "./language-switcher";
import { MobileMenu } from "./mobile-menu";
import { DesktopNavItem } from "./nav-menu";

export function marketLabel(market: MarketRef, config: StoreConfig) {
  const symbol =
    new Intl.NumberFormat(market.locale, {
      style: "currency",
      currency: config.market.currency,
      currencyDisplay: "narrowSymbol",
    })
      .formatToParts(0)
      .find((p) => p.type === "currency")?.value ?? "";
  return `${languageName(market.locale)} · ${symbol} ${config.market.currency}`;
}

export function AnnouncementBar({ messages }: { messages: string[] }) {
  if (!messages.length) return null;
  return (
    <p className="announce">
      {messages.map((m, i) => (
        <Fragment key={m}>
          {i > 0 && <span aria-hidden="true">·</span>}
          {m}
        </Fragment>
      ))}
    </p>
  );
}

function resolveNavHref(market: MarketRef, url: string, fallbackPath: string): string {
  const trimmed = url.trim();
  if (!trimmed) return href(market, fallbackPath);
  if (/^(https?:|mailto:|tel:|#|\/admin|\/super-admin|\/signup)/i.test(trimmed)) return trimmed;
  return href(market, trimmed.startsWith("/") ? trimmed : `/${trimmed}`);
}

// Header (design §header): drawer button and logo, the "main" menu from the admin, and search,
// account and bag. Navigation is cached with the menu; account and bag stream per request.
export async function SiteHeader({ market, config }: { market: MarketRef; config: StoreConfig }) {
  const [adminMenu, t] = await Promise.all([getMenu(market, "main"), getTranslations("header")]);
  // "Products" (the whole catalog) always leads the menu; skipped if the admin menu already has it
  const productsHref = href(market, "/products");
  const baseMenu = adminMenu.some((link) => link.href === productsHref)
    ? adminMenu
    : [{ label: t("products"), href: productsHref, children: [] }, ...adminMenu];
  // "About Us" and "Pricing" links in storefront navbar
  const aboutHref = href(market, "/about");
  const menuWithAbout = baseMenu.some((link) => link.href === aboutHref)
    ? baseMenu
    : [...baseMenu, { label: t("about"), href: aboutHref, children: [] }];
  const pricingHref = href(market, "/pricing");
  const menu = menuWithAbout.some((link) => link.href === pricingHref)
    ? menuWithAbout
    : [...menuWithAbout, { label: t("pricing"), href: pricingHref, children: [] }];
  const footerLinks = siteContent(market.locale).drawerLinks.map((l) => ({
    label: l.label,
    href: href(market, l.path),
  }));

  const customHeader = config.header;
  const variant: HeaderVariant = isHeaderVariant(customHeader?.variant) ? customHeader.variant : "default";
  const bgColor = customHeader?.bgColor?.trim() || "";
  const textColor = customHeader?.textColor?.trim() || "";
  const accentColor = customHeader?.accentColor?.trim() || "";
  const accentTextColor = customHeader?.accentTextColor?.trim() || "";
  const rootStyle = {
    ...(bgColor ? { backgroundColor: bgColor } : {}),
    ...(textColor ? { color: textColor } : {}),
  };
  const linkColorStyle = textColor ? { color: textColor } : undefined;
  const accentStyle = {
    ...(accentColor ? { backgroundColor: accentColor } : {}),
    ...(accentTextColor ? { color: accentTextColor } : {}),
  };
  const mobileMenuNode = (
    <MobileMenu
      storeName={config.storeName}
      links={menu.map((link) => ({ ...link, submenuLabel: t("submenu", { label: link.label }) }))}
      footerLinks={footerLinks}
      marketLabel={marketLabel(market, config)}
      labels={{ open: t("openMenu"), close: t("closeMenu"), menu: t("menu"), nav: t("mobileNav") }}
    />
  );

  // 01 · Editorial Centered Brand
  if (variant === "centered-editorial") {
    return (
      <HeaderBar
        variant="centered-editorial"
        className="border-b border-[#E6DFD5] bg-[#FFFFFF]"
        style={rootStyle}
      >
        <div className="pt-container grid h-20 grid-cols-3 items-center gap-4">
          <div className="flex items-center gap-4">
            {mobileMenuNode}
            <nav className="nav hidden md:flex" aria-label={t("primaryNav")}>
              {menu.slice(0, 4).map((link, i) => (
                <DesktopNavItem
                  key={`${i}-${link.href}`}
                  link={link}
                  submenuLabel={t("submenu", { label: link.label })}
                />
              ))}
            </nav>
          </div>
          <div className="flex items-center justify-center">
            <Logo name={config.storeName} href={href(market)} />
          </div>
          <div className="header-actions justify-end">
            <LanguageSwitcher
              locale={market.locale}
              market={market.market}
              languages={marketLanguages(config.market.locales)}
              placement="header"
            />
            <SearchDialog market={market} label={t("search")} />
            <Suspense fallback={<AccountButtonFallback market={market} label={t("signIn")} />}>
              <AccountButton market={market} />
            </Suspense>
            <Suspense fallback={<BagButtonFallback market={market} />}>
              <BagButton market={market} />
            </Suspense>
          </div>
        </div>
      </HeaderBar>
    );
  }

  // 02 · SaaS Split Navbar with Primary CTA
  if (variant === "saas-split") {
    const badgeText = customHeader?.badgeText?.trim() || "";
    const ctaLabel = customHeader?.ctaLabel?.trim() || "Start Free Trial";
    const ctaHref = resolveNavHref(market, customHeader?.ctaUrl ?? "", "/signup");
    const secondaryLabel = customHeader?.secondaryLabel?.trim() || "Store Admin";
    const secondaryHref = resolveNavHref(market, customHeader?.secondaryUrl ?? "", "/admin");

    return (
      <HeaderBar variant="saas-split" className="border-b border-[#E6DFD5] bg-[#FFFFFF]" style={rootStyle}>
        <div className="pt-container flex h-20 items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            {mobileMenuNode}
            <Logo name={config.storeName} href={href(market)} />
            {badgeText && (
              <span className="hidden items-center rounded border border-[#E6DFD5] bg-[#F2ECE4] px-2 py-0.5 font-mono text-xs text-[#006E65] sm:inline-flex">
                {badgeText}
              </span>
            )}
          </div>
          <nav className="nav hidden lg:flex" aria-label={t("primaryNav")}>
            {menu.slice(0, 5).map((link, i) => (
              <DesktopNavItem
                key={`${i}-${link.href}`}
                link={link}
                submenuLabel={t("submenu", { label: link.label })}
              />
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <LanguageSwitcher
              locale={market.locale}
              market={market.market}
              languages={marketLanguages(config.market.locales)}
              placement="header"
            />
            {secondaryLabel && (
              <Link
                href={secondaryHref}
                style={linkColorStyle}
                className="hidden text-sm font-semibold whitespace-nowrap text-[#6B625C]! transition-colors hover:text-[#4D0F28]! sm:inline-flex"
              >
                {secondaryLabel}
              </Link>
            )}
            <Link
              href={ctaHref}
              style={accentStyle}
              className="inline-flex items-center justify-center rounded bg-[#4D0F28] px-4 py-2 text-sm font-semibold whitespace-nowrap text-white! transition-opacity hover:opacity-90"
            >
              {ctaLabel}
            </Link>
            <Suspense fallback={<BagButtonFallback market={market} />}>
              <BagButton market={market} />
            </Suspense>
          </div>
        </div>
      </HeaderBar>
    );
  }

  // 03 · Dark Tobacco Luxury Header with Integrated Search
  if (variant === "dark-search") {
    const searchPlaceholder = customHeader?.searchPlaceholder?.trim() || "Search products, collections...";
    return (
      <HeaderBar
        variant="dark-search"
        className="on-dark border-b border-[#B89C82]/50 bg-[#3B281C] text-[#F6E1CE]"
        style={rootStyle}
      >
        <div className="pt-container flex h-20 items-center justify-between gap-5">
          <div className="flex shrink-0 items-center gap-4">
            {mobileMenuNode}
            <Logo name={config.storeName} href={href(market)} onDark />
            <div className="hidden sm:block">
              <LanguageSwitcher
                locale={market.locale}
                market={market.market}
                languages={marketLanguages(config.market.locales)}
                placement="header"
              />
            </div>
          </div>

          <HeaderInlineSearch market={market} placeholder={searchPlaceholder} label={t("search")} />

          <div className="flex shrink-0 items-center gap-4">
            <nav className="hidden items-center gap-5 lg:flex" aria-label={t("primaryNav")}>
              {menu.slice(0, 3).map((link, i) => (
                <Link
                  key={`${i}-${link.href}`}
                  href={link.href}
                  style={linkColorStyle}
                  className="text-sm font-semibold whitespace-nowrap text-[#F6E1CE]! transition-opacity hover:opacity-80"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <Suspense fallback={<AccountButtonFallback market={market} label={t("signIn")} />}>
              <AccountButton market={market} />
            </Suspense>
            <Suspense fallback={<BagButtonFallback market={market} />}>
              <BagButton market={market} />
            </Suspense>
          </div>
        </div>
      </HeaderBar>
    );
  }

  // Default · Classic Storefront Navbar
  return (
    <HeaderBar variant="default" style={rootStyle}>
      <div className="pt-container site-header__inner">
        <div className="site-header__start">
          {mobileMenuNode}
          <Logo name={config.storeName} href={href(market)} />
        </div>
        <nav className="nav" aria-label={t("primaryNav")}>
          {menu.map((link, i) => (
            // two items may point to the same page, so the position is part of the key
            <DesktopNavItem key={`${i}-${link.href}`} link={link} submenuLabel={t("submenu", { label: link.label })} />
          ))}
        </nav>
        <div className="header-actions">
          <LanguageSwitcher
            locale={market.locale}
            market={market.market}
            languages={marketLanguages(config.market.locales)}
            placement="header"
          />
          <SearchDialog market={market} label={t("search")} />
          <Suspense fallback={<AccountButtonFallback market={market} label={t("signIn")} />}>
            <AccountButton market={market} />
          </Suspense>
          <Suspense fallback={<BagButtonFallback market={market} />}>
            <BagButton market={market} />
          </Suspense>
        </div>
      </div>
    </HeaderBar>
  );
}
