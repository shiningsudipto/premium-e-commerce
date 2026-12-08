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

// The year is cached for a day so the footer stays part of the prerendered shell.
async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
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
  const footerLogoUrl = customFooter?.logoUrl?.trim() || "";
  const blurb = customFooter?.brandBlurb?.trim() || brandBlurb;
  const tagline = customFooter?.brandTagline?.trim() || brandTagline;
  const address = customFooter?.address?.trim() || "";
  const marks = customFooter?.paymentMarks?.length ? customFooter.paymentMarks : paymentMarks;
  const socialLinks = customFooter?.socials?.length ? customFooter.socials : socials;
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
        const companyIdx = rawColumns.findIndex((col) =>
          /company|প্রতিষ্ঠান/i.test(col.title),
        );
        const targetIdx = companyIdx >= 0 ? companyIdx : Math.max(0, rawColumns.length - 1);
        return rawColumns.map((col, idx) =>
          idx === targetIdx
            ? { ...col, links: [{ label: tHeader("about"), href: aboutHref }, ...col.links] }
            : col,
        );
      })();
  return (
    <footer className="footer on-dark" data-block="footer">
      <div className="pt-container">
        <div className="footer__top">
          <div className="footer__brand">
            {footerLogoUrl ? (
              <Link
                className="logo"
                href={href(market)}
                aria-label={t("backToTop", { store: config.storeName })}
              >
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
            <p className="muted">{blurb}</p>
            {address ? <p className="muted whitespace-pre-line">{address}</p> : null}
          </div>
          <div className="footer__cols">
            {columns.map((col, idx) => {
              const id = `f-${idx}-${col.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
              return (
                <nav key={`${idx}-${col.title}`} className="footer__col" aria-labelledby={id}>
                  <h2 id={id}>{col.title}</h2>
                  <ul>
                    {col.links.map((link, linkIdx) => (
                      <li key={`${linkIdx}-${link.href}`}>
                        <Link href={link.href}>{link.label}</Link>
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
