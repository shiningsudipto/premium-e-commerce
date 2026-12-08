import Link from "next/link";
import { cacheLife } from "next/cache";
import { getTranslations } from "next-intl/server";
import { siteContent } from "../../content";
import { getMenu } from "../../lib/catalog";
import { href } from "../../lib/links";
import type { MarketRef } from "../../lib/market";
import type { StoreConfig } from "../../lib/store-data";
import { marketLanguages } from "../../i18n/languages";
import { LanguageSwitcher } from "../header/language-switcher";
import { marketLabel } from "../header/site-header";
import { Icon } from "../storefront/icon";
import { Logo } from "../storefront/primitives";
import { FooterNewsletterForm } from "./footer-newsletter-form";
import { isFooterVariant, type FooterVariant } from "./footer-variants";

// The year is cached for a day so the footer stays part of the prerendered shell.
async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

function resolveFooterHref(market: MarketRef, url: string, fallbackPath: string): string {
  const trimmed = url.trim();
  if (!trimmed) return href(market, fallbackPath);
  if (/^(https?:|mailto:|tel:|#)/i.test(trimmed)) return trimmed;
  return href(market, trimmed.startsWith("/") ? trimmed : `/${trimmed}`);
}

export async function SiteFooter({ market, config }: { market: MarketRef; config: StoreConfig }) {
  const [t, tHeader, year, adminFooterMenu] = await Promise.all([
    getTranslations("footer"),
    getTranslations("header"),
    currentYear(),
    getMenu(market, "footer"),
  ]);
  const locale = marketLabel(market, config);
  const { brandBlurb, brandTagline, footerColumns, paymentMarks, socials } = siteContent(market.locale);
  const customFooter = config.footer;
  const variant: FooterVariant = isFooterVariant(customFooter?.variant) ? customFooter.variant : "default";
  const footerLogoUrl = customFooter?.logoUrl?.trim() || "";
  const blurb = customFooter?.brandBlurb?.trim() || brandBlurb;
  const tagline = customFooter?.brandTagline?.trim() || brandTagline;
  const address = customFooter?.address?.trim() || "";
  const marks = customFooter?.paymentMarks?.length ? customFooter.paymentMarks : paymentMarks;
  const socialLinks = customFooter?.socials?.length ? customFooter.socials : socials;
  const bgColor = customFooter?.bgColor?.trim() || "";
  const textColor = customFooter?.textColor?.trim() || "";
  const accentColor = customFooter?.accentColor?.trim() || "";
  const accentTextColor = customFooter?.accentTextColor?.trim() || "";
  const rootColorStyle = {
    ...(bgColor ? { backgroundColor: bgColor } : {}),
    ...(textColor ? { color: textColor } : {}),
  };
  const linkColorStyle = textColor ? { color: textColor } : undefined;
  const mutedTextStyle = textColor ? { color: textColor, opacity: 0.78 } : undefined;
  const headingTextStyle = textColor ? { color: textColor, opacity: 0.9 } : undefined;
  const accentStyle = {
    ...(accentColor ? { backgroundColor: accentColor } : {}),
    ...(accentTextColor ? { color: accentTextColor } : {}),
  };

  const rawColumns =
    adminFooterMenu.length > 0
      ? adminFooterMenu.map((col) => ({
          title: col.label,
          links:
            col.children.length > 0
              ? col.children.map((child) => ({ label: child.label, href: child.href }))
              : [{ label: col.label, href: col.href }],
        }))
      : footerColumns.map((col) => ({
          title: col.title,
          links: col.links.map((link) => ({ label: link.label, href: href(market, link.path) })),
        }));
  const aboutHref = href(market, "/about");
  const hasAboutLink = rawColumns.some((col) => col.links.some((l) => l.href === aboutHref));
  const columns = hasAboutLink
    ? rawColumns
    : (() => {
        const companyIdx = rawColumns.findIndex((col) => /company|প্রতিষ্ঠান/i.test(col.title));
        const targetIdx = companyIdx >= 0 ? companyIdx : Math.max(0, rawColumns.length - 1);
        return rawColumns.map((col, idx) =>
          idx === targetIdx ? { ...col, links: [{ label: tHeader("about"), href: aboutHref }, ...col.links] } : col,
        );
      })();

  const brandMark = footerLogoUrl ? (
    <Link className="logo" href={href(market)} aria-label={t("backToTop", { store: config.storeName })}>
      {/* eslint-disable-next-line @next/next/no-img-element -- custom store logo URL */}
      <img src={footerLogoUrl} alt={config.storeName} className="h-12 w-auto object-contain" />
    </Link>
  ) : (
    <Logo
      name={config.storeName}
      href={href(market)}
      onDark={variant !== "accent-cta"}
      label={t("backToTop", { store: config.storeName })}
    />
  );

  // 01 · Dark Tobacco Editorial Multi-Column Footer
  if (variant === "dark-editorial") {
    const showNewsletter = customFooter?.newsletterEnabled ?? true;
    const nlHeading = customFooter?.newsletterHeading?.trim() || "RELEASE NOTES";
    const nlDesc =
      customFooter?.newsletterDescription?.trim() ||
      "Monthly product updates, storefront drops, and seasonal lookbooks.";
    const visibleCols = columns.slice(0, showNewsletter ? 2 : 3);

    return (
      <footer
        className="on-dark w-full border-t border-[#B89C82]/40 bg-[#3B281C] text-[#F6E1CE]"
        style={rootColorStyle}
        data-block="footer"
        data-variant="dark-editorial"
      >
        <div className="pt-container py-14">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-4">
              {brandMark}
              <p className="max-w-xs text-sm leading-relaxed text-[#D6C0AA]" style={mutedTextStyle}>
                {blurb}
              </p>
              {address ? (
                <p className="whitespace-pre-line text-xs text-[#D6C0AA]/90" style={mutedTextStyle}>
                  {address}
                </p>
              ) : null}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="rounded border border-[#B89C82]/50 bg-[#533A2A] px-2.5 py-1 font-mono text-xs text-[#F6E1CE]">
                  {locale}
                </span>
                <LanguageSwitcher
                  locale={market.locale}
                  market={market.market}
                  languages={marketLanguages(config.market.locales)}
                  placement="footer"
                />
              </div>
            </div>

            {visibleCols.map((col, idx) => (
              <nav
                key={`${idx}-${col.title}`}
                className="flex flex-col gap-3 lg:col-span-2"
                aria-labelledby={`f-ed-${idx}`}
              >
                <h2
                  id={`f-ed-${idx}`}
                  style={headingTextStyle}
                  className="text-xs font-semibold uppercase tracking-widest text-[#D6C0AA]"
                >
                  {col.title}
                </h2>
                <ul className="flex flex-col gap-2.5 text-sm text-[#F6E1CE]">
                  {col.links.map((link, linkIdx) => (
                    <li key={`${linkIdx}-${link.href}`}>
                      <Link
                        href={link.href}
                        style={linkColorStyle}
                        className="text-[#F6E1CE]! transition-colors duration-150 hover:text-[#F6E1CE]/80! hover:underline"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}

            {showNewsletter && (
              <div className="flex flex-col gap-3 lg:col-span-4">
                <span
                  style={headingTextStyle}
                  className="text-xs font-semibold uppercase tracking-widest text-[#D6C0AA]"
                >
                  {nlHeading}
                </span>
                <p style={mutedTextStyle} className="text-sm text-[#D6C0AA]">
                  {nlDesc}
                </p>
                <FooterNewsletterForm accentColor={accentColor || undefined} accentTextColor={accentTextColor || undefined} />
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-[#B89C82]/40">
          <div className="pt-container flex flex-col items-center justify-between gap-4 py-5 sm:flex-row">
            <p style={mutedTextStyle} className="text-sm text-[#D6C0AA]">
              {t("rights", { year, store: config.storeName, tagline })}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <ul className="flex flex-wrap items-center gap-2" aria-label={t("paymentMethods")}>
                {marks.map((m) => (
                  <li
                    key={m}
                    className="rounded border border-[#B89C82]/40 bg-[#533A2A] px-2.5 py-1 font-mono text-xs text-[#D6C0AA]"
                  >
                    {m}
                  </li>
                ))}
              </ul>
              <ul className="socials" aria-label={t("social")}>
                {socialLinks.map((s) => (
                  <li key={s.label}>
                    <a href={s.url} aria-label={s.label} target="_blank" rel="noopener noreferrer">
                      <Icon name={s.icon} size="sm" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  // 02 · Oxblood Burgundy Signature Footer with Brand Watermark
  if (variant === "oxblood-signature") {
    const eyebrow = customFooter?.ctaEyebrow?.trim() || config.storeName.toUpperCase();
    const heading = customFooter?.ctaHeading?.trim() || blurb;
    const primaryLabel = customFooter?.ctaPrimaryLabel?.trim() || "Explore Catalog";
    const primaryHref = resolveFooterHref(market, customFooter?.ctaPrimaryUrl ?? "", "/products");
    const showWatermark = customFooter?.showWatermark ?? true;
    const watermark = customFooter?.watermarkText?.trim() || config.storeName.toUpperCase();
    const visibleCols = columns.slice(0, 3);

    return (
      <footer
        className="on-dark w-full overflow-hidden bg-[#4D0F28] text-white"
        style={rootColorStyle}
        data-block="footer"
        data-variant="oxblood-signature"
      >
        <div className="pt-container pt-14 pb-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
            <div className="flex flex-col items-start gap-4 lg:col-span-5">
              {brandMark}
              <span
                style={headingTextStyle}
                className="text-xs font-semibold uppercase tracking-widest text-[#FFECEF]"
              >
                {eyebrow}
              </span>
              <h2
                style={linkColorStyle}
                className="font-heading text-2xl leading-snug font-semibold text-white max-w-sm text-balance"
              >
                {heading}
              </h2>
              <Link
                href={primaryHref}
                style={accentStyle}
                className="mt-1 inline-flex items-center justify-center rounded bg-[#F6E1CE] px-5 py-2.5 text-sm font-semibold text-[#2A2522]! transition-opacity duration-150 hover:opacity-90"
              >
                {primaryLabel}
              </Link>
            </div>

            {visibleCols.map((col, idx) => (
              <nav
                key={`${idx}-${col.title}`}
                className="flex flex-col gap-3 lg:col-span-2"
                aria-labelledby={`f-ox-${idx}`}
              >
                <h3
                  id={`f-ox-${idx}`}
                  style={headingTextStyle}
                  className="text-xs font-semibold uppercase tracking-widest text-[#FFECEF]/80"
                >
                  {col.title}
                </h3>
                <ul className="flex flex-col gap-2.5 text-sm text-[#FFECEF]">
                  {col.links.map((link, linkIdx) => (
                    <li key={`${linkIdx}-${link.href}`}>
                      <Link
                        href={link.href}
                        style={linkColorStyle}
                        className="text-[#FFECEF]! transition-colors duration-150 hover:text-white! hover:underline"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}

            {visibleCols.length < 3 && (address || config.supportEmail) && (
              <div className="flex flex-col gap-2 text-sm text-[#FFECEF] lg:col-span-3">
                <span className="text-xs font-semibold uppercase tracking-widest text-[#FFECEF]/80">CONTACT</span>
                {config.supportEmail ? <span className="font-mono text-xs text-white">{config.supportEmail}</span> : null}
                {address ? <p className="whitespace-pre-line text-xs text-[#FFECEF]/85">{address}</p> : null}
              </div>
            )}
          </div>
        </div>

        {showWatermark && watermark && (
          <div className="pt-container overflow-hidden pt-2 pb-2 select-none" aria-hidden="true">
            <div className="font-heading text-6xl leading-none font-semibold tracking-tight whitespace-nowrap text-white/15 md:text-8xl lg:text-[8.5rem]">
              {watermark}
            </div>
          </div>
        )}

        <div className="border-t border-white/15">
          <div
            style={mutedTextStyle}
            className="pt-container flex flex-col items-center justify-between gap-3 py-4 text-sm text-[#FFECEF] sm:flex-row"
          >
            <span>{t("rights", { year, store: config.storeName, tagline })}</span>
            <div className="flex flex-wrap items-center gap-4">
              <ul className="socials" aria-label={t("social")}>
                {socialLinks.map((s) => (
                  <li key={s.label}>
                    <a href={s.url} aria-label={s.label} target="_blank" rel="noopener noreferrer">
                      <Icon name={s.icon} size="sm" />
                    </a>
                  </li>
                ))}
              </ul>
              <LanguageSwitcher
                locale={market.locale}
                market={market.market}
                languages={marketLanguages(config.market.locales)}
                placement="footer"
              />
            </div>
          </div>
        </div>
      </footer>
    );
  }

  // 03 · Deep Teal Accent CTA + Compact Sitemap Footer
  if (variant === "accent-cta") {
    const eyebrow = customFooter?.ctaEyebrow?.trim() || "CURATED COMMERCE";
    const heading = customFooter?.ctaHeading?.trim() || "Ready to explore the latest collection?";
    const primaryLabel = customFooter?.ctaPrimaryLabel?.trim() || "Shop All Products";
    const primaryHref = resolveFooterHref(market, customFooter?.ctaPrimaryUrl ?? "", "/products");
    const secondaryLabel = customFooter?.ctaSecondaryLabel?.trim() || "About Us";
    const secondaryHref = resolveFooterHref(market, customFooter?.ctaSecondaryUrl ?? "", "/about");
    const statusText = customFooter?.statusText?.trim() || `${config.storeName} · ${locale}`;

    return (
      <footer
        className="w-full border-t border-[#E6DFD5] bg-white text-[#1F1A17]"
        style={rootColorStyle}
        data-block="footer"
        data-variant="accent-cta"
      >
        <div className="bg-[#006E65] text-[#FBF6EF]" style={accentStyle}>
          <div className="pt-container flex flex-col justify-between gap-6 py-8 md:flex-row md:items-center">
            <div className="flex flex-col gap-1">
              <span
                style={accentTextColor ? { color: accentTextColor, opacity: 0.85 } : undefined}
                className="text-xs font-semibold uppercase tracking-widest text-[#F6E1CE]"
              >
                {eyebrow}
              </span>
              <h2
                style={accentTextColor ? { color: accentTextColor } : undefined}
                className="font-heading text-2xl leading-snug font-semibold text-[#FBF6EF]"
              >
                {heading}
              </h2>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <Link
                href={primaryHref}
                className="rounded bg-[#FAF7F2] px-5 py-2.5 text-sm font-semibold text-[#1F1A17]! transition-colors duration-150 hover:bg-[#F6E1CE]"
              >
                {primaryLabel}
              </Link>
              {secondaryLabel && (
                <Link
                  href={secondaryHref}
                  style={accentTextColor ? { color: accentTextColor, borderColor: accentTextColor } : undefined}
                  className="rounded border border-[#FBF6EF]/40 px-5 py-2.5 text-sm font-semibold text-[#FBF6EF]! transition-colors duration-150 hover:bg-[#FBF6EF]/10"
                >
                  {secondaryLabel}
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="pt-container py-10">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-5">
            <div className="flex flex-col gap-3 md:col-span-1">
              {brandMark}
              <p style={mutedTextStyle} className="text-xs leading-relaxed text-[#6B625C]">
                {blurb}
              </p>
              {address ? (
                <p style={mutedTextStyle} className="whitespace-pre-line text-xs text-[#6B625C]">
                  {address}
                </p>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-8 md:col-span-4 md:grid-cols-4">
              {columns.map((col, idx) => (
                <nav key={`${idx}-${col.title}`} className="flex flex-col gap-2.5" aria-labelledby={`f-ac-${idx}`}>
                  <h3
                    id={`f-ac-${idx}`}
                    style={headingTextStyle}
                    className="text-xs font-semibold uppercase tracking-widest text-[#4D0F28]"
                  >
                    {col.title}
                  </h3>
                  <ul className="flex flex-col gap-2 text-sm text-[#6B625C]">
                    {col.links.map((link, linkIdx) => (
                      <li key={`${linkIdx}-${link.href}`}>
                        <Link
                          href={link.href}
                          style={linkColorStyle}
                          className="text-[#6B625C]! transition-colors duration-150 hover:text-[#1F1A17]!"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-[#E6DFD5]">
          <div
            style={mutedTextStyle}
            className="pt-container flex flex-col items-center justify-between gap-3 py-4 text-sm text-[#6B625C] sm:flex-row"
          >
            <span className="inline-flex items-center gap-2">
              <span
                className="size-2 rounded-full bg-[#006E65]"
                style={accentColor ? { backgroundColor: accentColor } : undefined}
                aria-hidden="true"
              />
              {statusText}
            </span>
            <div className="flex flex-wrap items-center gap-4">
              <span>{t("rights", { year, store: config.storeName, tagline })}</span>
              <LanguageSwitcher
                locale={market.locale}
                market={market.market}
                languages={marketLanguages(config.market.locales)}
                placement="footer"
              />
            </div>
          </div>
        </div>
      </footer>
    );
  }

  // Default · Classic Storefront Footer
  return (
    <footer className="footer on-dark" style={rootColorStyle} data-block="footer" data-variant="default">
      <div className="pt-container">
        <div className="footer__top">
          <div className="footer__brand">
            {footerLogoUrl ? (
              <Link className="logo" href={href(market)} aria-label={t("backToTop", { store: config.storeName })}>
                {/* eslint-disable-next-line @next/next/no-img-element -- custom store logo URL */}
                <img src={footerLogoUrl} alt={config.storeName} className="h-12 w-auto object-contain" />
              </Link>
            ) : (
              <Logo
                name={config.storeName}
                href={href(market)}
                onDark
                label={t("backToTop", { store: config.storeName })}
              />
            )}
            <p className="muted" style={mutedTextStyle}>
              {blurb}
            </p>
            {address ? (
              <p className="muted whitespace-pre-line" style={mutedTextStyle}>
                {address}
              </p>
            ) : null}
          </div>
          <div className="footer__cols">
            {columns.map((col, idx) => {
              const id = `f-${idx}-${col.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
              return (
                <nav key={`${idx}-${col.title}`} className="footer__col" aria-labelledby={id}>
                  <h2 id={id} style={headingTextStyle}>
                    {col.title}
                  </h2>
                  <ul>
                    {col.links.map((link, linkIdx) => (
                      <li key={`${linkIdx}-${link.href}`}>
                        <Link href={link.href} style={linkColorStyle}>
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              );
            })}
          </div>
        </div>
        <div className="footer__bottom">
          <ul className="pay-marks" aria-label={t("paymentMethods")}>
            {marks.map((m) => (
              <li key={m} className="pay-mark">
                {m}
              </li>
            ))}
          </ul>
          <ul className="socials" aria-label={t("social")}>
            {socialLinks.map((s) => (
              <li key={s.label}>
                <a href={s.url} aria-label={s.label} target="_blank" rel="noopener noreferrer">
                  <Icon name={s.icon} size="sm" />
                </a>
              </li>
            ))}
          </ul>
          {/* the current language and currency, and the same page in the market's other languages */}
          <div className="flex flex-wrap items-center gap-2">
            <p className="locale">
              <span className="sr-only">{t("marketLabel", { market: locale })}</span>
              <Icon name="globe" size="sm" />
              <span aria-hidden="true">{locale}</span>
            </p>
            <LanguageSwitcher
              locale={market.locale}
              market={market.market}
              languages={marketLanguages(config.market.locales)}
              placement="footer"
            />
          </div>
          <p>{t("rights", { year, store: config.storeName, tagline })}</p>
        </div>
      </div>
    </footer>
  );
}
