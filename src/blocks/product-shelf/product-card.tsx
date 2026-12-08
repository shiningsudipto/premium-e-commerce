import { cn } from "@/lib/utils";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { artFor } from "../../components/storefront/art";
import { Media, type Tone } from "../../components/storefront/media";
import { Swatches } from "../../components/storefront/primitives";
import { QuickAdd } from "../../features/cart/quick-add";
import { HeartButton } from "../../features/wishlist/heart-button";
import type { ProductSummary } from "../../lib/catalog";
import { href } from "../../lib/links";
import type { MarketRef } from "../../lib/market";
import { formatMoney } from "../../lib/money";
import type { ProductCardLabels, ProductCardStyle } from "./product-card-styles";
export type { ProductCardStyle };

const TONES: Tone[] = ["mid", "warm", "light"];
const NEXT_TONE: Record<Tone, Tone> = { light: "mid", mid: "warm", warm: "light", dark: "mid" };

type Badge = { label: string; kind: "sale" | "low" | "new" | "out" };
export type BadgeLabels = { soldOut: string; new: string; sale: (percent: number) => string };

// The badge labels in the page's language, from a translator for the "product" namespace.
export const badgeLabels = (t: (key: "soldOut" | "badgeNew" | "badgeSale", values?: { percent: number }) => string) =>
  ({
    soldOut: t("soldOut"),
    new: t("badgeNew"),
    sale: (percent) => t("badgeSale", { percent }),
  }) satisfies BadgeLabels;

// Badges from what the listing knows: sold out, on sale (compare-at price), or tagged "new".
export function badgeFor(product: ProductSummary, labels: BadgeLabels): Badge | null {
  if (!product.availableForSale) return { label: labels.soldOut, kind: "out" };
  const price = product.price;
  if (price?.compareAtMinor && price.compareAtMinor > price.minMinor) {
    return { label: labels.sale(Math.round((1 - price.minMinor / price.compareAtMinor) * 100)), kind: "sale" };
  }
  if (product.tags.some((t) => t.toLowerCase() === "new")) return { label: labels.new, kind: "new" };
  return null;
}

// A product card: second angle on hover (default) or one of the 6 editorial variations.
export async function ProductCard({
  product,
  market,
  index,
  cardStyle = "default",
  cardLabels,
}: {
  product: ProductSummary;
  market: MarketRef;
  index: number;
  cardStyle?: ProductCardStyle;
  cardLabels?: Partial<ProductCardLabels>;
}) {
  const t = await getTranslations("product");
  const detailsLabel = cardLabels?.details?.trim() || "Details";
  const shopNowLabel = cardLabels?.shopNow?.trim() || "Shop Now";
  const quickViewLabel = cardLabels?.quickView?.trim() || "Quick View →";
  const productHref = href(market, `/products/${product.handle}`);
  const art = artFor(product.title, ...product.tags);
  const tone = TONES[index % TONES.length]!;
  const badge = badgeFor(product, badgeLabels(t));
  const price = product.price;
  const onSale = !!price?.compareAtMinor && price.compareAtMinor > price.minMinor;
  const fmt = (minor: number) => formatMoney(minor, price!.currency, market.locale);
  const amount = price
    ? price.minMinor === price.maxMinor
      ? fmt(price.minMinor)
      : t("from", { price: fmt(price.minMinor) })
    : null;
  const colour = product.swatches[0];
  const alt = colour
    ? t("cardAltColour", { title: product.title, colour: colour.toLowerCase() })
    : t("cardAlt", { title: product.title });
  const quickLabels = {
    add: cardLabels?.add?.trim() || t("quickAdd"),
    added: t("added"),
    soldOut: t("soldOut"),
    addAria: t("quickAddAria", { title: product.title }),
    soldOutAria: t("soldOutAria", { title: product.title }),
  };

  // Variation 1: Classic Editorial
  if (cardStyle === "editorial") {
    return (
      <li className="flex flex-col flex-1 bg-white border border-[#E6DFD5] rounded-xl overflow-hidden">
        <Link href={productHref} className="block aspect-[4/3] w-full overflow-hidden bg-[#F2ECE4] relative">
          <Media image={product.images[0]} art={art} tone={tone} alt={alt} sizes="(min-width: 1024px) 25vw, 50vw" />
          {badge && <span className={`badge badge--${badge.kind}`}>{badge.label}</span>}
        </Link>
        <div className="flex flex-col flex-1 justify-between p-6 gap-5">
          <div className="flex flex-col gap-2">
            {product.tags[0] && (
              <span className="text-xs font-semibold uppercase tracking-wider text-[#4D0F28]">{product.tags[0]}</span>
            )}
            <h3 className="h4 leading-snug text-[#1F1A17]">
              <Link href={productHref} className="hover:underline" style={{ color: "inherit" }}>
                {product.title}
              </Link>
            </h3>
          </div>
          <footer className="flex items-center justify-between pt-4 border-t border-[#E6DFD5] gap-4">
            {amount && (
              <span className="text-base font-semibold text-[#1F1A17] tabular-nums">
                {amount}
                {onSale && (
                  <s className="ml-2 text-xs font-normal text-[#6B625C]">{fmt(price!.compareAtMinor!)}</s>
                )}
              </span>
            )}
            <QuickAdd
              handle={product.handle}
              title={product.title}
              productHref={productHref}
              soldOut={!product.availableForSale}
              labels={quickLabels}
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#4D0F28] text-white text-sm font-semibold transition-all duration-200 ease-out hover:bg-[#3D021C] hover:shadow-sm whitespace-nowrap disabled:opacity-50"
            />
          </footer>
        </div>
      </li>
    );
  }

  // Variation 2: Atelier Framed
  if (cardStyle === "framed") {
    return (
      <li className="flex flex-col flex-1 justify-between bg-white border border-[#E6DFD5] rounded-xl p-4 gap-5">
        <div className="flex flex-col gap-4">
          <Link
            href={productHref}
            className="block aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#F2ECE4] border border-[#E6DFD5] relative"
          >
            <Media image={product.images[0]} art={art} tone={tone} alt={alt} sizes="(min-width: 1024px) 25vw, 50vw" />
            {badge && <span className={`badge badge--${badge.kind}`}>{badge.label}</span>}
          </Link>
          <div className="flex flex-col gap-1.5 px-1">
            {product.tags[0] && (
              <span className="text-xs font-semibold uppercase tracking-wider text-[#4D0F28]">{product.tags[0]}</span>
            )}
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="h4 leading-snug text-[#1F1A17]">
                <Link href={productHref} className="hover:underline" style={{ color: "inherit" }}>
                  {product.title}
                </Link>
              </h3>
              {amount && (
                <span className="text-base font-semibold text-[#1F1A17] tabular-nums whitespace-nowrap">{amount}</span>
              )}
            </div>
          </div>
        </div>
        <QuickAdd
          handle={product.handle}
          title={product.title}
          productHref={productHref}
          soldOut={!product.availableForSale}
          labels={quickLabels}
          className="w-full inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#4D0F28] text-white text-sm font-semibold transition-all duration-200 ease-out hover:bg-[#3D021C] hover:shadow-sm disabled:opacity-50"
        />
      </li>
    );
  }

  // Variation 3: Merchandising + Swatches
  if (cardStyle === "merchandising") {
    return (
      <li className="flex flex-col flex-1 bg-white border border-[#E6DFD5] rounded-xl overflow-hidden">
        <Link href={productHref} className="relative block aspect-[4/3] w-full overflow-hidden bg-[#F2ECE4]">
          <Media image={product.images[0]} art={art} tone={tone} alt={alt} sizes="(min-width: 1024px) 25vw, 50vw" />
          {badge && (
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-white border border-[#E6DFD5] text-xs font-semibold uppercase tracking-wider text-[#4D0F28]">
              {badge.label}
            </span>
          )}
        </Link>
        <div className="flex flex-col flex-1 justify-between p-6 gap-5">
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <h3 className="h4 leading-snug text-[#1F1A17]">
                <Link href={productHref} className="hover:underline" style={{ color: "inherit" }}>
                  {product.title}
                </Link>
              </h3>
              {amount && (
                <span className="text-base font-semibold text-[#1F1A17] tabular-nums whitespace-nowrap">{amount}</span>
              )}
            </div>
            <Swatches colours={product.swatches} />
          </div>
          <footer className="grid grid-cols-2 gap-3 pt-4 border-t border-[#E6DFD5]">
            <Link
              href={productHref}
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg border border-[#E6DFD5] bg-white text-[#1F1A17]! text-sm font-semibold transition-all duration-200 ease-out hover:border-[#4D0F28] hover:text-[#4D0F28]! whitespace-nowrap"
            >
              {detailsLabel}
            </Link>
            <QuickAdd
              handle={product.handle}
              title={product.title}
              productHref={productHref}
              soldOut={!product.availableForSale}
              labels={quickLabels}
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-[#4D0F28] text-white text-sm font-semibold transition-all duration-200 ease-out hover:bg-[#3D021C] hover:shadow-sm whitespace-nowrap disabled:opacity-50"
            />
          </footer>
        </div>
      </li>
    );
  }

  // Variation 4: Quick-Action
  if (cardStyle === "quick_select") {
    return (
      <li className="flex flex-col flex-1 bg-white border border-[#E6DFD5] rounded-xl overflow-hidden">
        <Link href={productHref} className="block aspect-[4/3] w-full overflow-hidden bg-[#F2ECE4] relative">
          <Media image={product.images[0]} art={art} tone={tone} alt={alt} sizes="(min-width: 1024px) 25vw, 50vw" />
          {badge && <span className={`badge badge--${badge.kind}`}>{badge.label}</span>}
        </Link>
        <div className="flex flex-col flex-1 justify-between p-6 gap-5">
          <div className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="h4 leading-snug text-[#1F1A17]">
                <Link href={productHref} className="hover:underline" style={{ color: "inherit" }}>
                  {product.title}
                </Link>
              </h3>
              {amount && (
                <span className="text-base font-semibold text-[#1F1A17] tabular-nums whitespace-nowrap">{amount}</span>
              )}
            </div>
            <Swatches colours={product.swatches} />
          </div>
          <QuickAdd
            handle={product.handle}
            title={product.title}
            productHref={productHref}
            soldOut={!product.availableForSale}
            labels={quickLabels}
            className="w-full inline-flex items-center justify-center px-5 py-2.5 rounded-lg border border-[#E6DFD5] bg-white text-[#1F1A17] text-sm font-semibold transition-all duration-200 ease-out hover:border-[#4D0F28] hover:text-[#4D0F28] disabled:opacity-50"
          />
        </div>
      </li>
    );
  }

  // Variation 5: Tinted Surface + Pill
  if (cardStyle === "tinted_pill") {
    return (
      <li className="flex flex-col flex-1 justify-between bg-[#F2ECE4] border border-[#E6DFD5] rounded-xl p-5 gap-5">
        <div className="flex flex-col gap-4 text-center items-center">
          <Link
            href={productHref}
            className="block aspect-[4/3] w-full overflow-hidden rounded-lg bg-white border border-[#E6DFD5] relative"
          >
            <Media image={product.images[0]} art={art} tone={tone} alt={alt} sizes="(min-width: 1024px) 25vw, 50vw" />
            {badge && <span className={`badge badge--${badge.kind}`}>{badge.label}</span>}
          </Link>
          <div className="flex flex-col gap-1 items-center">
            <h3 className="h4 leading-snug text-[#1F1A17]">
              <Link href={productHref} className="hover:underline" style={{ color: "inherit" }}>
                {product.title}
              </Link>
            </h3>
            {amount && <span className="text-base font-semibold text-[#4D0F28] tabular-nums pt-1">{amount}</span>}
          </div>
        </div>
        <Link
          href={productHref}
          className="w-full inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-[#4D0F28] text-white! text-sm font-semibold transition-all duration-200 ease-out hover:bg-[#3D021C] hover:text-white! hover:shadow-sm"
        >
          {shopNowLabel}
        </Link>
      </li>
    );
  }

  // Variation 6: Editorial Overlay
  if (cardStyle === "overlay") {
    return (
      <li className="relative flex flex-col flex-1 justify-end min-h-80 rounded-xl overflow-hidden border border-[#E6DFD5] bg-[#1F1A17]">
        <div className="absolute inset-0">
          <Media image={product.images[0]} art={art} tone={tone} alt={alt} sizes="(min-width: 1024px) 25vw, 50vw" />
        </div>
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#1F1A17]/90 via-[#1F1A17]/35 to-transparent"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-col gap-3 p-6">
          <div className="flex items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              {(badge?.label || product.tags[0]) && (
                <span className="text-xs font-semibold uppercase tracking-wider text-[#FFECEF]">
                  {badge?.label ?? product.tags[0]}
                </span>
              )}
              <h3 className="h4 leading-snug text-white">
                <Link href={productHref} className="hover:underline" style={{ color: "#FFFFFF" }}>
                  {product.title}
                </Link>
              </h3>
            </div>
            {amount && <span className="text-base font-semibold text-white tabular-nums whitespace-nowrap">{amount}</span>}
          </div>
          <Link
            href={productHref}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-white text-[#1F1A17]! text-sm font-semibold transition-all duration-200 ease-out hover:bg-[#4D0F28] hover:text-white! hover:shadow-sm"
          >
            {quickViewLabel}
          </Link>
        </div>
      </li>
    );
  }

  return (
    <li className="card">
      <div className="card__media">
        <Media image={product.images[0]} art={art} tone={tone} alt={alt} sizes="(min-width: 1024px) 25vw, 50vw" />
        <Media
          image={product.images[1]}
          art={art}
          tone={NEXT_TONE[tone]}
          alt=""
          caption={product.images[1] ? undefined : t("secondAngle")}
          flip
          decorative
          className="ph--alt"
          sizes="(min-width: 1024px) 25vw, 50vw"
        />
        {badge && <span className={`badge badge--${badge.kind}`}>{badge.label}</span>}
        <HeartButton
          productId={product.id}
          title={product.title}
          signInHref={href(market, "/account/sign-in")}
          className="card__heart"
        />
        <QuickAdd
          handle={product.handle}
          title={product.title}
          productHref={productHref}
          soldOut={!product.availableForSale}
          labels={{
            add: t("quickAdd"),
            added: t("added"),
            soldOut: t("soldOut"),
            addAria: t("quickAddAria", { title: product.title }),
            soldOutAria: t("soldOutAria", { title: product.title }),
          }}
        />
      </div>
      <div className="card__body">
        <h3 className="card__title">
          <Link className="card__link" href={productHref}>
            {product.title}
          </Link>
        </h3>
        <div className="card__meta">
          <Swatches colours={product.swatches} />
          {amount && (
            <p className={cn("price", onSale && "price--sale")}>
              <span className="sr-only">
                {onSale
                  ? t("salePrice", { price: amount, was: fmt(price!.compareAtMinor!) })
                  : t("price", { price: amount })}
              </span>
              <span aria-hidden="true">{amount}</span>
              {onSale && <s aria-hidden="true">{fmt(price!.compareAtMinor!)}</s>}
            </p>
          )}
        </div>
      </div>
    </li>
  );
}

export function ProductGridSkeleton({ count = 8, label }: { count?: number; label: string }) {
  return (
    <>
      <p className="sr-only">{label}</p>
      <div className="product-grid" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="sk-card">
            <div className="sk-media sk" />
            <div className="sk-line sk-line--mid sk" />
            <div className="sk-line sk-line--short sk" />
          </div>
        ))}
      </div>
    </>
  );
}
