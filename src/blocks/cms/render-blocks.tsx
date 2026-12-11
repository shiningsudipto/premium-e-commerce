import Link from "next/link";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { ProductCard, ProductGridSkeleton, type ProductCardStyle } from "../product-shelf/product-card";
import { NewsletterForm } from "../letters/newsletter-form";
import { artFor } from "../../components/storefront/art";
import { Icon } from "../../components/storefront/icon";
import { Media, type MediaImage } from "../../components/storefront/media";
import { RichText } from "../../components/storefront/rich-text";
import { Stars } from "../../components/storefront/primitives";
import { RecentlyViewed } from "../../features/recommendations/recently-viewed";
import { listBlogPosts } from "../../lib/blog";
import { getCollection, getTrendingProducts, listProducts, type ProductSummary } from "../../lib/catalog";
import type { MarketRef } from "../../lib/market";
import { href as marketHref } from "../../lib/links";
import { experimentOf, matchesAudience, matchesExperiment, personalAudience, type CmsBlock } from "./blocks";
import { ExperimentExposure } from "./exposure";
import { gridLayout, type GridLayout } from "./grid-layout";
import { PreviewBlockHighlight } from "./preview-highlight";
import { ScrollRail } from "./scroll-rail";
import { Carousel, Countdown, Tabs } from "./interactive";
import { BeforeAfterBlock } from "../before-after";
import { CustomerLogos } from "../customer-logos";
import { VideoHero } from "../video-hero";
import { videoSource } from "./video";
import { currentAssignments, currentVisitor } from "./visitor";

// Page-builder blocks (spec §9.1) for CMS pages: every type in the API's block registry has a
// renderer here; a type this storefront doesn't know yet renders nothing, so the admin can ship
// new blocks first. References (image IDs, global sections, hand-picked products) arrive already
// resolved with the page, so the page renders from one cached fetch.

export type PageRefs = {
  media: Record<string, MediaImage>;
  sections: Record<string, CmsBlock[]>;
  products: Record<string, ProductSummary>;
};

type Labels = Awaited<ReturnType<typeof labelsFor>>;
type Ctx = { market: MarketRef; refs: PageRefs; labels: Labels; depth: number };
type Renderer = (props: Record<string, unknown>, ctx: Ctx, children: CmsBlock[]) => ReactNode;

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);
const SAFE_HREF = /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i;
// site paths in blocks are written without the market ("/collections/sale")
const link = (value: unknown, ctx: Ctx) => {
  const h = str(value);
  if (!h || !SAFE_HREF.test(h)) return undefined;
  return h.startsWith("/") ? marketHref(ctx.market, h) : h;
};
const demoImage = (ratio: "1-1" | "16-9" | "3-2" | "4-3" | "4-5" | "9-16", alt = "Demo preview"): MediaImage => ({
  url: `/images/demo-ratio/${ratio}-demo-image.png`,
  alt,
});

const mediaOf = (id: unknown, ctx: Ctx, alt?: unknown): MediaImage | null => {
  const m = str(id) ? ctx.refs.media[id as string] : undefined;
  return m ? { ...m, alt: str(alt) ?? m.alt } : null;
};
const items = (v: unknown) => (Array.isArray(v) ? (v as Record<string, unknown>[]) : []);

const HERO_DEMO: Record<
  string,
  {
    eyebrow: string;
    badge?: string;
    heading: string;
    subheading: string;
    ctaLabel: string;
    secondaryCtaLabel?: string;
  }
> = {
  split: {
    eyebrow: "Autumn / Winter 2026",
    heading: "Objects Shaped by Hand, Built for Quiet Living",
    subheading:
      "Small-batch textiles, wheel-thrown stoneware, and vegetable-tanned leather crafted with independent ateliers across Kyoto and Florence.",
    ctaLabel: "Explore Collection",
    secondaryCtaLabel: "Read The Journal →",
  },
  overlay: {
    eyebrow: "Atelier Monograph",
    heading: "The Art of Unhurried Craft",
    subheading:
      "Step inside our partner workshops where unbleached flax, mineral clay, and oak-bark leather are shaped without shortcuts.",
    ctaLabel: "Discover the Atelier",
    secondaryCtaLabel: "View Lookbook →",
  },
  centered: {
    eyebrow: "New Release · Curated Objects",
    heading: "Tactile Essentials for the Modern Home",
    subheading:
      "Considered pieces designed to age with grace—from handwoven throws to sculptural tableware and bridle leather goods.",
    ctaLabel: "Shop New Arrivals",
  },
  bento: {
    eyebrow: "Edition No. 08",
    badge: "Winter 2026",
    heading: "Materiality First, Always",
    subheading:
      "Curated home objects and personal goods made from honest, traceable materials that deepen in character over time.",
    ctaLabel: "Explore the Edit →",
  },
  asymmetric: {
    eyebrow: "Tableware Series",
    heading: "Morning Rituals in Raw Stoneware",
    subheading:
      "Hand-thrown in Saga using iron-rich coastal clay and finished in a quiet matte mineral glaze for everyday gatherings.",
    ctaLabel: "Shop Ceramics",
    secondaryCtaLabel: "Meet the Potters",
  },
  architectural: {
    eyebrow: "Signature Leather Goods",
    heading: "Crafted to Endure",
    subheading:
      "Full-grain Tuscan bridle hide, hand-saddle stitched and paired with solid unlacquered brass hardware.",
    ctaLabel: "Reserve Bridle Tote",
  },
};

const COUNTDOWN_DEMO: Record<string, { eyebrow: string; heading: string; ctaLabel?: string }> = {
  boxed: { eyebrow: "Atelier Release", heading: "Autumn Linen Capsule", ctaLabel: "Notify Me" },
  tinted: { eyebrow: "Private Archive", heading: "Seasonal Sale Ends In", ctaLabel: "Shop Archive →" },
  burgundy: { eyebrow: "Limited · 50 Pieces", heading: "Bridle Leather Edition", ctaLabel: "Reserve Early Access" },
  arc_rings: { eyebrow: "Atelier Dispatch", heading: "Autumn Collection Launch", ctaLabel: "Remind me →" },
  dotted_rings: { eyebrow: "COUNTDOWN", heading: "Private Archive" },
};

function containerBoxStyle(p: Record<string, unknown>) {
  const pad =
    { none: "0", sm: "var(--space-3)", md: "var(--space-5)", lg: "var(--space-7)" }[String(p.padding)] ?? "0";
  const customBg = str(p.bgColor);
  const customText = str(p.textColor);
  const bgClass =
    !customBg && p.background === "tinted"
      ? "rounded-lg bg-muted/50"
      : !customBg && p.background === "light"
        ? "rounded-lg bg-card border"
        : "";
  const borderStyle =
    p.borderStyle === "solid" || p.borderStyle === "dashed" || p.borderStyle === "dotted"
      ? p.borderStyle
      : "none";
  const borderWidth = typeof p.borderWidth === "number" ? Math.max(0, Math.min(12, p.borderWidth)) : 1;
  const hasBorder = borderStyle !== "none" && borderWidth > 0;
  const radiusMap: Record<string, string> = { none: "0", sm: "4px", md: "10px", lg: "16px" };
  const borderRadius = radiusMap[String(p.radius ?? "md")] ?? "10px";

  return {
    bgClass,
    style: {
      padding: pad,
      ...(customBg ? { backgroundColor: customBg, borderRadius } : {}),
      ...(customText ? { color: customText } : {}),
      ...(hasBorder
        ? {
            borderStyle,
            borderWidth: `${borderWidth}px`,
            borderColor: str(p.borderColor) || "#E6DFD5",
            borderRadius,
          }
        : {}),
    },
  };
}

const RENDERERS: Record<string, Renderer> = {
  hero: (p, ctx) => {
    const style = str(p.style) ?? "classic";
    const demo = HERO_DEMO[style] ?? HERO_DEMO.split!;
    const rawHeading = str(p.heading);
    const eyebrow = str(p.eyebrow) ?? demo.eyebrow;
    const badge = str(p.badge) ?? demo.badge;
    const heading = !rawHeading || rawHeading === "Headline" ? demo.heading : rawHeading;
    const subheading = str(p.subheading) ?? demo.subheading;
    const cta = link(p.ctaHref, ctx) ?? (demo.ctaLabel ? link("/products", ctx) : null);
    const ctaLabel = str(p.ctaLabel) ?? demo.ctaLabel;
    const ctaBgColor = str(p.ctaBgColor);
    const ctaTextColor = str(p.ctaTextColor);
    const primaryBtnStyle: CSSProperties | undefined =
      ctaBgColor || ctaTextColor
        ? {
            ...(ctaBgColor ? { backgroundColor: ctaBgColor } : {}),
            ...(ctaTextColor ? { color: ctaTextColor } : {}),
          }
        : undefined;
    const secondaryCta = link(p.secondaryCtaHref, ctx) ?? (demo.secondaryCtaLabel ? link("/blog", ctx) : null);
    const secondaryCtaLabel = str(p.secondaryCtaLabel) ?? demo.secondaryCtaLabel;
    const image = mediaOf(p.imageMediaId, ctx);
    const art = artFor(heading ?? "");
    const highlights = items(p.highlights)
      .map((h) => ({ value: str(h.value), label: str(h.label) }))
      .filter((h) => h.value || h.label);

    if (style === "split") {
      return (
        <section className="hero-v hero-v--split" data-component-variant="split">
          <div className="hero-v__grid">
            <div className="hero-v__copy">
              {eyebrow && <span className="hero-v__eyebrow">{eyebrow}</span>}
              {heading && <h2 className="hero-v__heading">{heading}</h2>}
              {subheading && <p className="hero-v__sub">{subheading}</p>}
              {((cta && ctaLabel) || (secondaryCta && secondaryCtaLabel)) && (
                <div className="hero-v__actions">
                  {cta && ctaLabel && (
                    <Link className="hero-v__btn-primary" href={cta} style={primaryBtnStyle}>
                      {ctaLabel}
                    </Link>
                  )}
                  {secondaryCta && secondaryCtaLabel && (
                    <Link className="hero-v__btn-secondary" href={secondaryCta}>
                      {secondaryCtaLabel}
                    </Link>
                  )}
                </div>
              )}
            </div>
            <div className="hero-v__media">
              <Media
                image={image ?? demoImage("4-3", heading ?? "Hero preview")}
                art={art}
                alt=""
                decorative
                sizes="(min-width: 1024px) 50vw, 100vw"
                priority={ctx.depth === 0}
              />
            </div>
          </div>
        </section>
      );
    }

    if (style === "overlay") {
      return (
        <section className="hero-v hero-v--overlay" data-component-variant="overlay">
          <div className="hero-v__bg">
            <Media
              image={image ?? demoImage("16-9", heading ?? "Hero preview")}
              art={art}
              alt=""
              decorative
              sizes="100vw"
              priority={ctx.depth === 0}
            />
          </div>
          <div className="hero-v__scrim" aria-hidden="true" />
          <div className="hero-v__copy">
            {eyebrow && <span className="hero-v__eyebrow">{eyebrow}</span>}
            {heading && <h2 className="hero-v__heading">{heading}</h2>}
            {subheading && <p className="hero-v__sub">{subheading}</p>}
            {((cta && ctaLabel) || (secondaryCta && secondaryCtaLabel)) && (
              <div className="hero-v__actions">
                {cta && ctaLabel && (
                  <Link className="hero-v__btn-light" href={cta} style={primaryBtnStyle}>
                    {ctaLabel}
                  </Link>
                )}
                {secondaryCta && secondaryCtaLabel && (
                  <Link className="hero-v__btn-ghost" href={secondaryCta}>
                    {secondaryCtaLabel}
                  </Link>
                )}
              </div>
            )}
          </div>
        </section>
      );
    }

    if (style === "centered") {
      const customStrip = [
        image,
        mediaOf(p.showcaseImage2MediaId, ctx),
        mediaOf(p.showcaseImage3MediaId, ctx),
      ].filter((img): img is NonNullable<typeof img> => Boolean(img));
      const stripImages =
        customStrip.length > 0
          ? customStrip
          : [demoImage("4-3", "Showcase 1"), demoImage("4-3", "Showcase 2"), demoImage("4-3", "Showcase 3")];
      const useMulti = stripImages.length > 1;
      return (
        <section className="hero-v hero-v--centered" data-component-variant="centered">
          <div className="hero-v__copy">
            {eyebrow && <span className="hero-v__eyebrow">{eyebrow}</span>}
            {heading && <h2 className="hero-v__heading">{heading}</h2>}
            {subheading && <p className="hero-v__sub">{subheading}</p>}
            {cta && ctaLabel && (
              <div className="hero-v__actions">
                <Link className="hero-v__btn-primary" href={cta} style={primaryBtnStyle}>
                  {ctaLabel}
                </Link>
              </div>
            )}
          </div>
          {stripImages.length > 0 && (
            <div className={`hero-v__strip ${useMulti ? "hero-v__strip--multi" : "hero-v__strip--single"}`}>
              {stripImages.map((img, i) => (
                <div key={i} className="hero-v__media">
                  <Media
                    image={img}
                    art={art}
                    alt=""
                    decorative
                    sizes={useMulti ? "(min-width: 768px) 33vw, 100vw" : "90vw"}
                    priority={ctx.depth === 0 && i === 0}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      );
    }

    if (style === "bento") {
      const bentoStats =
        highlights.length > 0
          ? highlights.slice(0, 2)
          : [
              { value: "48", label: "Independent partner workshops" },
              { value: "100%", label: "Natural flax, clay & bridle hide" },
            ];
      return (
        <section className="hero-v hero-v--bento" data-component-variant="bento">
          <div className="hero-v__main">
            {(eyebrow || badge) && (
              <div className="hero-v__top">
                {eyebrow ? <span className="hero-v__eyebrow">{eyebrow}</span> : <span />}
                {badge && <span className="hero-v__badge">{badge}</span>}
              </div>
            )}
            <div className="hero-v__copy">
              {heading && <h2 className="hero-v__heading">{heading}</h2>}
              {subheading && <p className="hero-v__sub">{subheading}</p>}
              {cta && ctaLabel && (
                <div className="hero-v__actions">
                  <Link className="hero-v__btn-light" href={cta} style={primaryBtnStyle}>
                    {ctaLabel}
                  </Link>
                </div>
              )}
            </div>
          </div>
          <div className="hero-v__side">
            <div className="hero-v__media">
              <Media
                image={image ?? demoImage("16-9", heading ?? "Hero preview")}
                art={art}
                alt=""
                decorative
                sizes="(min-width: 1024px) 42vw, 100vw"
                priority={ctx.depth === 0}
              />
            </div>
            {bentoStats.length > 0 && (
              <div className="hero-v__stats">
                {bentoStats.map((st, i) => (
                  <div key={i} className="hero-v__stat">
                    {st.value && <span className="hero-v__stat-val">{st.value}</span>}
                    {st.label && <span className="hero-v__stat-lbl">{st.label}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      );
    }

    if (style === "asymmetric") {
      return (
        <section className="hero-v hero-v--asymmetric" data-component-variant="asymmetric">
          <div className="hero-v__card">
            {eyebrow && <span className="hero-v__eyebrow">{eyebrow}</span>}
            {heading && <h2 className="hero-v__heading">{heading}</h2>}
            {subheading && <p className="hero-v__sub">{subheading}</p>}
            {((cta && ctaLabel) || (secondaryCta && secondaryCtaLabel)) && (
              <div className="hero-v__actions">
                {cta && ctaLabel && (
                  <Link className="hero-v__btn-primary" href={cta} style={primaryBtnStyle}>
                    {ctaLabel}
                  </Link>
                )}
                {secondaryCta && secondaryCtaLabel && (
                  <Link className="hero-v__link" href={secondaryCta}>
                    {secondaryCtaLabel}
                  </Link>
                )}
              </div>
            )}
          </div>
          <div className="hero-v__media">
            <Media
              image={image ?? demoImage("16-9", heading ?? "Hero preview")}
              art={art}
              alt=""
              decorative
              sizes="(min-width: 1024px) 75vw, 100vw"
              priority={ctx.depth === 0}
            />
          </div>
        </section>
      );
    }

    if (style === "architectural") {
      const specs =
        highlights.length > 0
          ? highlights.slice(0, 3)
          : [
              { value: "01", label: "Tuscan Hide" },
              { value: "02", label: "Solid Brass" },
              { value: "03", label: "Lifetime Care" },
            ];
      return (
        <section className="hero-v hero-v--architectural" data-component-variant="architectural">
          <div className="hero-v__left">
            <div className="hero-v__copy">
              {eyebrow && <span className="hero-v__eyebrow">{eyebrow}</span>}
              {heading && <h2 className="hero-v__heading">{heading}</h2>}
              {subheading && <p className="hero-v__sub">{subheading}</p>}
              {cta && ctaLabel && (
                <div className="hero-v__actions">
                  <Link className="hero-v__btn-primary" href={cta} style={primaryBtnStyle}>
                    {ctaLabel}
                  </Link>
                </div>
              )}
            </div>
            {specs.length > 0 && (
              <div className="hero-v__specs">
                {specs.map((sp, i) => (
                  <div key={i} className="hero-v__spec">
                    <span className="hero-v__spec-num">{sp.value ?? String(i + 1).padStart(2, "0")}</span>
                    {sp.label && <span className="hero-v__spec-lbl">{sp.label}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="hero-v__media">
            <Media
              image={image ?? demoImage("4-3", heading ?? "Hero preview")}
              art={art}
              alt=""
              decorative
              sizes="(min-width: 1024px) 50vw, 100vw"
              priority={ctx.depth === 0}
            />
          </div>
        </section>
      );
    }

    const align = p.align === "left" || p.align === "right" ? p.align : "center";
    return (
      <section
        className={`block-hero${align !== "left" ? ` block-hero--${align}` : ""}${image ? "block-hero--image" : ""}`}
      >
        {image && (
          <div className="block-hero__media">
            <Media
              image={image}
              art={art}
              alt=""
              decorative
              sizes="100vw"
              priority={ctx.depth === 0}
            />
          </div>
        )}
        <div className="block-hero__body">
          <h2 className="h2">{heading}</h2>
          {subheading && <p className="lede">{subheading}</p>}
          {cta && ctaLabel && (
            <Link className="btn btn--primary" href={cta}>
              {ctaLabel}
            </Link>
          )}
        </div>
      </section>
    );
  },

  rich_text: (p) => <RichText value={p.document} className="prose max-w-none" />,

  // A text section from a list of elements: eyebrow, heading (*accent* words, line breaks), text,
  // quote, details rows and buttons, optionally on a tinted or light card.
  content_stack: (p, ctx) => {
    const elements = Array.isArray(p.elements) ? (p.elements as StackElement[]) : [];
    const bg =
      p.background === "tinted" || p.background === "light" ? ` cms-stack--card cms-stack--${p.background}` : "";
    const alignCls = p.align === "center" ? " cms-stack--center" : p.align === "right" ? " cms-stack--right" : "";
    const widthCls =
      p.width === "narrow" || p.width === "wide" || p.width === "full" || p.width === "medium"
        ? ` cms-stack--w-${p.width}`
        : "";
    const fontCls =
      p.fontStyle === "serif" || p.fontStyle === "sans" || p.fontStyle === "italic" || p.fontStyle === "mono"
        ? ` cms-stack--font-${p.fontStyle}`
        : "";
    const sectionColor = str(p.color);
    return (
      <div
        className={`cms-stack${bg}${alignCls}${widthCls}${fontCls}`}
        style={sectionColor ? { color: sectionColor } : undefined}
      >
        {elements.map((el, i) => (
          <StackPart key={i} el={el} ctx={ctx} />
        ))}
      </div>
    );
  },

  // label, heading (with an italic accent line), paragraphs and a button: e.g. the text half of a
  // "text + image" layout
  heading_text: (p, ctx) => {
    const cta = link(p.ctaHref, ctx);
    const label = str(p.ctaLabel);
    const paragraphs = (str(p.body) ?? "")
      .split(/\n\s*\n/)
      .map((t) => t.trim())
      .filter(Boolean);
    const style =
      p.ctaStyle === "secondary" ? "btn btn--secondary" : p.ctaStyle === "link" ? "cms-text__link" : "btn btn--primary";
    return (
      <div className={`cms-text${p.align === "center" ? "cms-text--center" : ""}`} style={{ color: "inherit" }}>
        {str(p.eyebrow) && (
          <p className="eyebrow" style={{ color: "inherit", opacity: 0.85 }}>
            {str(p.eyebrow)}
          </p>
        )}
        <h2 className={`${p.size === "medium" ? "h2" : "display"} break-words`} style={{ color: "inherit" }}>
          {str(p.heading)}
          {str(p.headingAccent) && (
            <>
              <br />
              <em>{str(p.headingAccent)}</em>
            </>
          )}
        </h2>
        {paragraphs.map((t, i) => (
          <p key={i} className="cms-text__body" style={{ color: "inherit", opacity: 0.82 }}>
            {t}
          </p>
        ))}
        {cta && label && (
          <Link className={style} href={cta}>
            {label} <Icon name="arrow" size="sm" />
          </Link>
        )}
      </div>
    );
  },

  image: (p, ctx) => {
    const customMax = typeof p.maxWidth === "number" && p.maxWidth > 0 ? `${p.maxWidth}px` : undefined;
    const sizeMax = { full: "100%", lg: "480px", md: "360px", sm: "240px", xs: "160px" }[String(p.size)] ?? "100%";
    const maxWidth = customMax ?? sizeMax;
    const marginInline =
      p.align === "center" ? "auto" : p.align === "right" ? "auto 0" : undefined;
    const figureStyle = { width: "100%", maxWidth, ...(marginInline ? { marginInline } : {}) };
    const fitClass = p.fit === "contain" ? " [&_img]:object-contain" : "";

    const image = mediaOf(p.mediaId, ctx, p.alt) ?? (str(p.url) ? { url: str(p.url)!, alt: str(p.alt) ?? null } : null);
    if (!image) {
      // no image chosen yet: the design's line-art placeholder in the chosen shape, so a new
      // layout looks finished until a photo is added (blocks with neither shape nor caption stay empty)
      if (!p.shape || p.shape === "original") return null;
      const shapeRatio = { portrait: "4 / 5", square: "1 / 1", landscape: "16 / 9" }[String(p.shape)] ?? "4 / 5";
      const demoRatio =
        p.shape === "square" ? "1-1" : p.shape === "landscape" ? "16-9" : "4-5";
      return (
        <figure className="cms-figure" style={figureStyle}>
          <div className={`cms-image${fitClass}`} style={{ aspectRatio: shapeRatio }}>
            <Media
              image={demoImage(demoRatio, str(p.alt) ?? str(p.caption) ?? "Image placeholder")}
              art={artFor(str(p.alt) ?? "", str(p.caption) ?? "")}
              tone="warm"
              alt={str(p.alt) ?? ""}
              caption={str(p.caption)}
              decorative={!str(p.alt)}
            />
          </div>
        </figure>
      );
    }
    const target = link(p.href, ctx);
    const shape = { portrait: "4 / 5", square: "1 / 1", landscape: "16 / 9" }[String(p.shape)];
    const ratio = shape ?? (image.width && image.height ? `${image.width} / ${image.height}` : "4 / 3");
    const caption = str(p.caption);
    const overlay = p.captionStyle === "overlay" && caption;
    const img = (
      <div className={`cms-image${fitClass}`} style={{ aspectRatio: ratio }}>
        <Media image={image} art="tote" alt={image.alt ?? ""} sizes="(min-width: 1024px) 50vw, 100vw" />
        {overlay && <span className="cms-image__caption">{caption}</span>}
      </div>
    );
    return (
      <figure className="cms-figure" style={figureStyle}>
        {target ? <Link href={target}>{img}</Link> : img}
        {caption && !overlay && <figcaption className="muted">{caption}</figcaption>}
      </figure>
    );
  },

  video: (p, ctx) => {
    const source = videoSource(p.url, { autoplay: p.autoplay === true, loop: p.loop === true });
    if (!source) return null;
    if (source.kind === "embed") {
      return (
        <div className="cms-video">
          <iframe
            src={source.src}
            title={ctx.labels.video}
            loading="lazy"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      );
    }
    const poster = mediaOf(p.posterMediaId, ctx);
    return (
      <div className="cms-video">
        <video
          src={source.src}
          poster={poster?.url}
          controls
          playsInline
          preload="metadata"
          // autoplay is only allowed muted
          autoPlay={p.autoplay === true}
          muted={p.autoplay === true}
          loop={p.loop === true}
        />
      </div>
    );
  },

  carousel: (p, ctx) => {
    const motion = p.motion === "scroll" ? "scroll" : "swipe";
    const head = blockHead(p);
    const seconds = typeof p.autoplaySeconds === "number" ? Math.min(30, Math.max(0, p.autoplaySeconds)) : 0;

    if (p.content === "products") {
      const limit = typeof p.limit === "number" ? Math.min(24, Math.max(2, p.limit)) : 8;
      const frame = { motion, head, seconds, ctx } as const;
      if (p.source === "products") {
        const picked = (Array.isArray(p.productIds) ? p.productIds : [])
          .map((id) => (typeof id === "string" ? ctx.refs.products[id] : undefined))
          .filter((x): x is ProductSummary => !!x)
          .slice(0, limit);
        return picked.length ? <ProductFrame {...frame} products={picked} /> : null;
      }
      const filter = { category: "category", collection: "collection", product_type: "productType" }[
        typeof p.source === "string" ? p.source : "category"
      ];
      const ref = str(p.ref);
      if (!filter || !ref) return null;
      return (
        <Suspense fallback={<ProductGridSkeleton count={4} label="" />}>
          <ProductCarousel {...frame} filter={filter} refHandle={ref} limit={limit} />
        </Suspense>
      );
    }

    const slides = items(p.slides).flatMap((s, i) => {
      const image = mediaOf(s.mediaId, ctx, s.heading);
      if (!image) return [];
      const heading = str(s.heading);
      const body = str(s.body);
      const linkLabel = str(s.linkLabel);
      const target = link(s.href, ctx);
      const content = (
        <div className="cms-carousel__card">
          <div className="cms-carousel__media">
            <Media
              image={image}
              art="tote"
              alt={heading ?? image.alt ?? ""}
              sizes={motion === "scroll" ? "(min-width: 1024px) 30vw, 82vw" : "(min-width: 1024px) 60vw, 90vw"}
            />
          </div>
          {(heading || body || (target && linkLabel)) && (
            <div className="cms-carousel__text">
              {heading && <h3 className="cms-carousel__caption">{heading}</h3>}
              {body && <p className="muted">{body}</p>}
              {target && linkLabel && (
                <span className="link-arrow">
                  {linkLabel}
                  <Icon name="arrow" size="sm" />
                </span>
              )}
            </div>
          )}
        </div>
      );
      // the whole card is the link; the link text (if any) is its visible cue
      return [
        {
          key: `${i}-${s.mediaId}`,
          label: heading ?? image.alt ?? `${i + 1}`,
          content: target ? <Link href={target}>{content}</Link> : content,
        },
      ];
    });
    if (!slides.length) return null;
    if (motion === "scroll") {
      return (
        <ScrollRail
          head={head}
          kind="slides"
          count={slides.length}
          label={str(p.title) ?? ctx.labels.carousel.region}
          swipeHint={ctx.labels.carousel.swipe}
          items={slides.map((s, i) => (
            <li key={s.key} className="cms-carousel__slide" aria-label={`${i + 1} / ${slides.length}: ${s.label}`}>
              {s.content}
            </li>
          ))}
        />
      );
    }
    return (
      <div className="cms-carousel-block">
        {head}
        <Carousel slides={slides} autoplaySeconds={seconds} labels={ctx.labels.carousel} />
      </div>
    );
  },

  product_grid: (p, ctx) => {
    const layout = gridLayout(p);
    const limit = layout.count;
    const title = blockHead(p);
    const cardStyle: ProductCardStyle =
      typeof p.cardStyle === "string" &&
      ["default", "editorial", "framed", "merchandising", "quick_select", "tinted_pill", "overlay"].includes(p.cardStyle)
        ? (p.cardStyle as ProductCardStyle)
        : "default";
    if (p.source === "products") {
      // hand-picked, in the editor's order; pieces no longer on sale are simply skipped
      const picked = (Array.isArray(p.productIds) ? p.productIds : [])
        .map((id) => (typeof id === "string" ? ctx.refs.products[id] : undefined))
        .filter((x): x is ProductSummary => !!x)
        .slice(0, limit);
      if (!picked.length) return null;
      return (
        <section className="section">
          {title}
          <ul className={layout.className} style={layout.style}>
            {picked.map((product, i) => (
              <ProductCard key={product.id} product={product} market={ctx.market} index={i} cardStyle={cardStyle} />
            ))}
          </ul>
        </section>
      );
    }
    const source = p.source === "category" || p.source === "collection" ? p.source : null;
    const ref = str(p.ref);
    if (!source || !ref) return null;
    return (
      <section className="section">
        {title}
        <Suspense fallback={<ProductGridSkeleton count={Math.min(limit, 8)} label="" />}>
          <ProductGridBlock
            market={ctx.market}
            source={source}
            refHandle={ref}
            limit={limit}
            layout={layout}
            cardStyle={cardStyle}
          />
        </Suspense>
      </section>
    );
  },

  blog_grid: (p, ctx) => {
    const columns = Math.min(4, Math.max(1, Number(p.columns) || 3));
    const rows = Math.min(8, Math.max(1, Number(p.rows) || 1));
    const count = Math.min(24, columns * rows);
    const source = p.source === "category" || p.source === "all" ? p.source : "latest";
    const cardStyle =
      typeof p.cardStyle === "string" &&
      ["editorial", "tinted", "frameless", "overlay", "typographic", "headline_first"].includes(p.cardStyle)
        ? (p.cardStyle as BlogCardStyle)
        : "editorial";
    const category = source === "category" ? str(p.category) : undefined;
    const showViewAll = p.showViewAll !== false && source !== "all";
    const title = str(p.title);
    const subtitle = str(p.subtitle);
    const safeColor = (v: unknown) =>
      typeof v === "string" && /^(#[0-9a-f]{3,8}|rgb\([^)]+\))$/i.test(v.trim()) ? v.trim() : undefined;
    const titleColor = safeColor(p.titleColor);
    const cardTitleColor = safeColor(p.cardTitleColor);
    const cardTitleSize = p.cardTitleSize === "sm" || p.cardTitleSize === "lg" ? p.cardTitleSize : "md";

    return (
      <section className="section">
        {(title || subtitle || showViewAll) && (
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              {title && (
                <h2 className="h3" style={titleColor ? { color: titleColor } : undefined}>
                  {title}
                </h2>
              )}
              {subtitle && <p className="muted text-sm">{subtitle}</p>}
            </div>
            {showViewAll && (
              <Link href={marketHref(ctx.market, "/blog")} className="cms-stack__link text-sm">
                View all <Icon name="arrow" size="sm" />
              </Link>
            )}
          </div>
        )}
        <Suspense fallback={null}>
          <BlogGridBlock
            market={ctx.market}
            category={category}
            cardStyle={cardStyle}
            columns={columns}
            count={count}
            showExcerpt={p.showExcerpt !== false}
            showDate={p.showDate !== false}
            showAuthor={p.showAuthor !== false}
            showCategory={p.showCategory !== false}
            showReadMore={p.showReadMore !== false}
            cardTitleColor={cardTitleColor}
            cardTitleSize={cardTitleSize}
          />
        </Suspense>
      </section>
    );
  },

  collection_list: (p, ctx) => {
    const handles = (Array.isArray(p.collectionHandles) ? p.collectionHandles : [])
      .filter((h): h is string => typeof h === "string" && !!h)
      .slice(0, 12);
    if (!handles.length) return null;
    return (
      <section className="section">
        {str(p.title) && (
          <h2 className="h3" style={{ marginBottom: "var(--space-5)" }}>
            {str(p.title)}
          </h2>
        )}
        <Suspense fallback={null}>
          <CollectionTiles market={ctx.market} handles={handles} />
        </Suspense>
      </section>
    );
  },

  testimonial: (p, ctx) => {
    const list = items(p.items);
    if (!list.length) return null;
    const rawStyle = str(p.style);
    const style =
      rawStyle === "editorial" || rawStyle === "centered" || rawStyle === "burgundy" || rawStyle === "classic"
        ? rawStyle
        : "classic";
    if (style === "classic") {
      return (
        <section className="section card-list card-list--2">
          {list.map((item, i) => (
            <figure className="box" key={i}>
              {typeof item.rating === "number" && <Stars label={`${item.rating} / 5`} size="sm" />}
              <blockquote>{str(item.quote)}</blockquote>
              <figcaption className="muted">— {str(item.author)}</figcaption>
            </figure>
          ))}
        </section>
      );
    }
    const cols = typeof p.columns === "number" ? Math.min(3, Math.max(1, Math.round(p.columns))) : 3;
    return (
      <section className={`section testi-grid${cols > 1 ? ` testi-grid--${cols}` : ""}`}>
        {list.map((item, i) => {
          const quote = str(item.quote);
          const author = str(item.author);
          const role = str(item.role);
          const badge = str(item.badge) ?? "Collector Note";
          const rating = typeof item.rating === "number" ? item.rating : 5;
          const avatar = mediaOf(item.avatarMediaId, ctx, author) ?? demoImage("1-1", author ?? "Customer");
          return (
            <article key={i} className={`testi-v testi-v--${style}`} data-component-variant={style}>
              <div className="testi-v__body">
                {style === "editorial" && (
                  <div className="testi-v__stars">
                    <Stars label={`${rating} out of 5 stars`} size="sm" />
                  </div>
                )}
                {style === "centered" && (
                  <span className="testi-v__mark" aria-hidden="true">
                    “
                  </span>
                )}
                {style === "burgundy" && <span className="testi-v__badge">{badge}</span>}
                {quote && (
                  <blockquote
                    className={`testi-v__quote${style === "editorial" || style === "burgundy" ? " testi-v__quote--italic" : ""}`}
                  >
                    {style === "centered" ? quote : `“${quote.replace(/^“|”$/g, "")}”`}
                  </blockquote>
                )}
              </div>
              <footer className="testi-v__foot">
                <div className="testi-v__avatar">
                  <Media image={avatar} art={artFor(author ?? "Customer")} alt={author ?? "Customer"} sizes="48px" />
                </div>
                <div className="testi-v__meta">
                  {author && <span className="testi-v__author">{author}</span>}
                  {role && <span className="testi-v__role">{role}</span>}
                </div>
              </footer>
            </article>
          );
        })}
      </section>
    );
  },

  faq: (p) => <Disclosures title={str(p.title)} items={p.items} titleKey="question" bodyKey="answer" />,
  accordion: (p) => (
    <Disclosures
      title={str(p.title)}
      variant={(str(p.style) as "hairline" | "outlined" | "filled" | undefined) ?? "hairline"}
      items={p.items}
      titleKey="title"
      bodyKey="content"
      single={p.allowMultiple !== true}
    />
  ),

  tabs: (p, ctx, children) => {
    const list = items(p.items).filter((i) => str(i.title));
    if (!list.length) return null;
    const rawStyle = str(p.style);
    const style = rawStyle === "underline" || rawStyle === "pill" || rawStyle === "classic" ? rawStyle : "classic";
    return (
      <Tabs
        style={style}
        items={list.map((i, idx) => {
          const tabNum = idx + 1;
          const nestedBlocks = children.filter((child, cIdx) => {
            const explicit = (child.settings as { tabIndex?: number } | undefined)?.tabIndex;
            if (typeof explicit === "number") return explicit === tabNum;
            // legacy positional fallback if nestedBlock was set on the tab item
            if (typeof i.nestedBlock === "number") return i.nestedBlock - 1 === cIdx;
            return cIdx === idx;
          });
          return {
            title: str(i.title)!,
            heading: str(i.heading),
            content: (
              <>
                {i.content != null && <RichText value={i.content} />}
                {nestedBlocks.length > 0 && (
                  <div className={i.content ? "tabs-v__nested" : undefined} style={{ display: "grid", gap: "1.25rem" }}>
                    {nestedBlocks.map((nested, nIdx) => (
                      <div key={nested.id ?? nIdx}>{renderBlock(nested, { ...ctx, depth: ctx.depth + 1 })}</div>
                    ))}
                  </div>
                )}
              </>
            ),
          };
        })}
      />
    );
  },

  countdown: (p, ctx) => {
    const rawStyle = str(p.style);
    const style =
      rawStyle === "boxed" ||
      rawStyle === "tinted" ||
      rawStyle === "burgundy" ||
      rawStyle === "arc_rings" ||
      rawStyle === "dotted_rings" ||
      rawStyle === "classic"
        ? rawStyle
        : "classic";
    const demo = COUNTDOWN_DEMO[style] ?? COUNTDOWN_DEMO.boxed!;
    const rawHeading = str(p.heading);
    const heading = !rawHeading || rawHeading === "Sale ends in" ? demo.heading : rawHeading;
    const rawEndsAt = str(p.endsAt);
    const endsAt =
      rawEndsAt && !Number.isNaN(Date.parse(rawEndsAt))
        ? rawEndsAt
        : new Date(Date.now() + 4 * 86400_000 + 18 * 3600_000).toISOString();
    const ends = new Intl.DateTimeFormat(ctx.market.locale, { dateStyle: "long", timeStyle: "short" }).format(
      new Date(endsAt),
    );
    return (
      <Countdown
        heading={heading}
        eyebrow={str(p.eyebrow) ?? demo.eyebrow}
        style={style}
        ctaLabel={str(p.ctaLabel) ?? demo.ctaLabel}
        ctaHref={link(p.ctaHref, ctx) ?? (demo.ctaLabel ? link("/products", ctx) ?? undefined : undefined)}
        endsAt={endsAt}
        hideWhenDone={p.hideWhenDone === true}
        endsLabel={ctx.labels.countdownEnds.replace("{date}", ends)}
        labels={ctx.labels.countdown}
      />
    );
  },

  // Trending is the same for everyone: rendered here and cached with the catalog. Recently viewed
  // lives in the shopper's browser, so the browser fills it in (and leaves it out when empty).
  recommendations: (p, ctx) => {
    const limit = typeof p.limit === "number" ? Math.min(24, Math.max(1, Math.round(p.limit))) : 8;
    const title = str(p.title);
    if (p.placement === "recently_viewed") {
      return (
        <RecentlyViewed
          market={ctx.market}
          title={title ?? ctx.labels.recentlyViewed}
          limit={limit}
          className="section"
        />
      );
    }
    if (p.placement !== "trending") return null;
    return (
      <Suspense fallback={<ProductGridSkeleton count={Math.min(limit, 8)} label="" />}>
        <TrendingBlock market={ctx.market} title={title ?? ctx.labels.trending} limit={limit} />
      </Suspense>
    );
  },

  // Newsletter sign-up: a full-width band in the brand colour (default) or plain. By default only a
  // Subscribe button shows; clicking it reveals the email field and a Submit button.
  newsletter: (p, ctx) => {
    const band = p.style !== "plain";
    return (
      <section className={band ? "section cms-newsletter cms-newsletter--band on-dark" : "section cms-newsletter"}>
        <div className="cms-newsletter__inner">
          {str(p.heading) && <h2 className={band ? "h2" : "h3"}>{str(p.heading)}</h2>}
          {str(p.body) && <p className="cms-newsletter__body">{str(p.body)}</p>}
          <NewsletterForm
            consent={<span className="consent">{ctx.labels.newsletterConsent}</span>}
            reveal={p.revealOnClick !== false}
            revealLabel={str(p.buttonLabel)}
            submitLabel={str(p.submitLabel)}
          />
        </div>
      </section>
    );
  },

  columns: (p, ctx, children) => {
    const gap =
      { none: "0", sm: "var(--space-3)", md: "var(--space-5)", lg: "var(--space-7)" }[String(p.gap)] ??
      "var(--space-5)";
    const count = Math.max(1, children.length);
    // two columns can have uneven widths; three or more are always equal
    const ratio = { "60-40": "3fr 2fr", "40-60": "2fr 3fr", "67-33": "2fr 1fr", "33-67": "1fr 2fr" }[String(p.ratio)];
    const template =
      count === 2 && ratio
        ? ratio
            .split(" ")
            .map((w) => `minmax(0, ${w})`)
            .join(" ")
        : `repeat(${count}, minmax(0, 1fr))`;
    const align = { center: "center", bottom: "end" }[String(p.align)] ?? "start";
    const box = containerBoxStyle(p);
    const classes = [
      "cms-columns",
      p.stackOnMobile === false && "cms-columns--keep",
      p.stackOnMobile !== false && p.reverseOnMobile === true && "cms-columns--reverse",
      box.bgClass,
    ]
      .filter(Boolean)
      .join(" ");
    return (
      <div
        className={classes}
        style={{
          gap,
          alignItems: align,
          gridTemplateColumns: template,
          ["--cols-template" as string]: template,
          ...box.style,
        }}
      >
        {children.map((child, i) => {
          const isStickyCol = child.type === "column" && child.props?.sticky === true;
          return (
            <div
              key={child.id ?? i}
              className={isStickyCol ? "cms-columns__col lg:sticky lg:top-24 lg:self-start" : "cms-columns__col"}
            >
              {renderBlock(child, { ...ctx, depth: ctx.depth + 1 })}
            </div>
          );
        })}
      </div>
    );
  },

  section: (p, ctx, children) => {
    const pad =
      { none: "0", sm: "var(--space-4)", md: "var(--space-7)", lg: "var(--space-9)" }[String(p.padding)] ??
      "var(--space-7)";
    const gap =
      { none: "0", sm: "var(--space-3)", md: "var(--space-5)", lg: "var(--space-7)" }[String(p.gap)] ??
      "var(--space-5)";
    const customBg = str(p.bgColor);
    const customText = str(p.textColor);
    const bgClass =
      !customBg && p.background === "dark"
        ? " on-dark bg-neutral-900 text-neutral-50"
        : !customBg && p.background === "tinted"
          ? " bg-muted/50"
          : !customBg && p.background === "light"
            ? " bg-card"
            : "";
    const innerClass =
      p.maxWidth === "full"
        ? "w-full"
        : p.maxWidth === "wide"
          ? "mx-auto w-full max-w-7xl px-4 sm:px-6"
          : "pt-container";
    const unit = p.contentWidthUnit === "%" ? "%" : "px";
    const customWidth = typeof p.contentWidth === "number" && p.contentWidth > 0 ? `${p.contentWidth}${unit}` : undefined;
    const marginInline = customWidth
      ? p.align === "left"
        ? "0 auto 0 0"
        : p.align === "right"
          ? "0 0 0 auto"
          : "auto"
      : undefined;
    return (
      <section
        className={`cms-section${bgClass}`}
        style={{
          paddingBlock: pad,
          ...(customBg ? { backgroundColor: customBg } : {}),
          ...(customText ? { color: customText } : {}),
        }}
      >
        <div
          className={customWidth ? "w-full px-4 sm:px-6" : innerClass}
          style={{
            display: "flex",
            flexDirection: "column",
            gap,
            ...(customWidth ? { maxWidth: customWidth, marginInline } : {}),
          }}
        >
          {children.map((child, i) => (
            <div key={child.id ?? i}>{renderBlock(child, { ...ctx, depth: ctx.depth + 1 })}</div>
          ))}
        </div>
      </section>
    );
  },

  column: (p, ctx, children) => {
    const gap =
      { none: "0", sm: "var(--space-3)", md: "var(--space-5)", lg: "var(--space-7)" }[String(p.gap)] ??
      "var(--space-3)";
    const align = p.align === "center" ? "center" : p.align === "right" ? "end" : "start";
    const textAlign = p.align === "center" ? "center" : p.align === "right" ? "right" : "left";
    const eyebrow = str(p.eyebrow);
    const box = containerBoxStyle(p);

    return (
      <div
        className={`cms-column${box.bgClass ? ` ${box.bgClass}` : ""}`}
        style={{
          display: "flex",
          flexDirection: "column",
          gap,
          alignItems: align,
          textAlign,
          ...box.style,
        }}
      >
        {eyebrow && (
          <p className="eyebrow" style={{ marginBottom: 0 }}>
            {eyebrow}
          </p>
        )}
        {children.map((child, i) => (
          <div key={child.id ?? i} id={child.id} className="scroll-mt-24" style={{ width: "100%" }}>
            {renderBlock(child, { ...ctx, depth: ctx.depth + 1 })}
          </div>
        ))}
      </div>
    );
  },

  button: (p, ctx) => {
    const target = link(p.href, ctx);
    const label = str(p.label);
    if (!target || !label) return null;

    const variantPresets: Record<
      string,
      { bg: string; fg: string; hoverBg: string; hoverFg: string; borderW: number; borderC: string; hoverBorderC: string; radius?: string }
    > = {
      primary: { bg: "#4D0F28", fg: "#FFFFFF", hoverBg: "#3D021C", hoverFg: "#FFFFFF", borderW: 0, borderC: "transparent", hoverBorderC: "transparent" },
      secondary: { bg: "#FFFFFF", fg: "#1F1A17", hoverBg: "#FFFFFF", hoverFg: "#4D0F28", borderW: 1, borderC: "#E6DFD5", hoverBorderC: "#4D0F28" },
      tonal: { bg: "#F2ECE4", fg: "#4D0F28", hoverBg: "#FFECEF", hoverFg: "#4D0F28", borderW: 0, borderC: "transparent", hoverBorderC: "transparent" },
      ghost: { bg: "transparent", fg: "#4D0F28", hoverBg: "#F2ECE4", hoverFg: "#3D021C", borderW: 0, borderC: "transparent", hoverBorderC: "transparent" },
      pill: { bg: "#4D0F28", fg: "#FFFFFF", hoverBg: "#3D021C", hoverFg: "#FFFFFF", borderW: 0, borderC: "transparent", hoverBorderC: "transparent", radius: "9999px" },
      underline: { bg: "transparent", fg: "#4D0F28", hoverBg: "transparent", hoverFg: "#3D021C", borderW: 1, borderC: "#4D0F28", hoverBorderC: "#3D021C", radius: "0px" },
      charcoal: { bg: "#1F1A17", fg: "#FAF7F2", hoverBg: "#4D0F28", hoverFg: "#FFFFFF", borderW: 0, borderC: "transparent", hoverBorderC: "transparent" },
      custom: { bg: "#4D0F28", fg: "#FFFFFF", hoverBg: "#3D021C", hoverFg: "#FFFFFF", borderW: 0, borderC: "#4D0F28", hoverBorderC: "#3D021C" },
    };

    const variantKey = typeof p.variant === "string" && variantPresets[p.variant] ? p.variant : p.style === "secondary" ? "secondary" : p.style === "link" ? "underline" : "primary";
    const preset = variantPresets[variantKey]!;

    const radiusMap: Record<string, string> = { none: "0px", sm: "4px", md: "8px", lg: "16px", full: "9999px" };
    const radius =
      p.radius === "custom" && typeof p.customRadiusPx === "number"
        ? `${p.customRadiusPx}px`
        : typeof p.radius === "string" && radiusMap[p.radius]
          ? radiusMap[p.radius]!
          : preset.radius ?? "8px";

    const safeColor = (v: unknown) => (typeof v === "string" && /^(#[0-9a-f]{3,8}|rgb\([^)]+\)|transparent)$/i.test(v.trim()) ? v.trim() : undefined);
    const bg = safeColor(p.bgColor) ?? preset.bg;
    const fg = safeColor(p.textColor) ?? preset.fg;
    const hoverBg = safeColor(p.hoverBgColor) ?? (safeColor(p.bgColor) ? bg : preset.hoverBg);
    const hoverFg = safeColor(p.hoverTextColor) ?? (safeColor(p.textColor) ? fg : preset.hoverFg);
    const borderW = typeof p.borderWidth === "number" ? `${p.borderWidth}px` : `${preset.borderW}px`;
    const borderStyle = p.borderStyle === "dashed" || p.borderStyle === "none" ? p.borderStyle : "solid";
    const borderC = safeColor(p.borderColor) ?? preset.borderC;
    const hoverBorderC = safeColor(p.hoverBorderColor) ?? (safeColor(p.borderColor) ? borderC : preset.hoverBorderC);

    const sizeClass = p.size === "sm" ? "cms-btn--sm" : p.size === "lg" ? "cms-btn--lg" : "cms-btn--md";
    const justify = p.align === "center" ? "center" : p.align === "right" ? "flex-end" : "flex-start";
    const showArrow = p.showArrow !== false;

    return (
      <div style={{ display: "flex", justifyContent: justify }}>
        <Link
          href={target}
          className={`cms-btn ${sizeClass}${variantKey === "underline" ? " cms-btn--underline" : ""}`}
          style={{
            ["--btn-bg" as string]: bg,
            ["--btn-fg" as string]: fg,
            ["--btn-hover-bg" as string]: hoverBg,
            ["--btn-hover-fg" as string]: hoverFg,
            ["--btn-border-width" as string]: borderW,
            ["--btn-border-style" as string]: borderStyle,
            ["--btn-border-color" as string]: borderC,
            ["--btn-hover-border-color" as string]: hoverBorderC,
            ["--btn-radius" as string]: variantKey === "pill" && p.radius === "md" ? "9999px" : radius,
          }}
        >
          <span>{label}</span>
          {showArrow && <Icon name="arrow" size="sm" />}
        </Link>
      </div>
    );
  },

  spacer: (p) => {
    const size = ["sm", "md", "lg", "xl"].includes(String(p.size)) ? String(p.size) : "md";
    return <div className={`spacer-${size}`} aria-hidden="true" />;
  },

  divider: (p) => {
    const style = p.style === "dashed" || p.style === "dotted" ? p.style : "solid";
    const thickness = typeof p.thickness === "number" ? Math.min(12, Math.max(1, p.thickness)) : 1;
    const width = ["100%", "75%", "50%", "25%"].includes(String(p.width)) ? String(p.width) : "100%";
    const marginInline = p.align === "left" ? "0 auto 0 0" : p.align === "right" ? "0 0 0 auto" : "auto";
    const marginBlock =
      { none: "0", sm: "var(--space-2)", md: "var(--space-5)", lg: "var(--space-7)" }[String(p.spacing)] ??
      "var(--space-5)";
    const color =
      typeof p.color === "string" && /^(#[0-9a-f]{3,8}|rgb\([^)]+\))$/i.test(p.color.trim())
        ? p.color.trim()
        : "var(--color-border, #e6dfd5)";
    return (
      <hr
        aria-hidden="true"
        style={{
          border: 0,
          borderTop: `${thickness}px ${style} ${color}`,
          width,
          marginInline,
          marginBlock,
        }}
      />
    );
  },

  // Global sections are published SECTION pages, resolved with the page and already filtered by
  // market and schedule (lib/pages.ts). They can't nest further sections.
  section_ref: (p, ctx) => {
    const handle = str(p.sectionHandle);
    if (!handle || ctx.depth > 2) return null;
    const blocks = (ctx.refs.sections[handle] ?? []).filter((b) => b.type !== "section_ref");
    return blocks.map((b, i) => <div key={b.id ?? i}>{renderBlock(b, { ...ctx, depth: ctx.depth + 1 })}</div>);
  },

  before_after: (p, ctx) => {
    const beforeMedia = mediaOf(p.beforeImageMediaId, ctx, p.beforeAlt);
    const afterMedia = mediaOf(p.afterImageMediaId, ctx, p.afterAlt);
    return (
      <BeforeAfterBlock
        eyebrow={str(p.eyebrow)}
        heading={str(p.heading)}
        headingAccent={str(p.headingAccent)}
        description={str(p.description)}
        primaryCtaLabel={str(p.primaryCtaLabel)}
        secondaryCtaLabel={str(p.secondaryCtaLabel)}
        sliderProps={{
          initialSplit: typeof p.initialSplit === "number" ? p.initialSplit : undefined,
          "data-start":
            typeof p.dataStart === "number" || typeof p.dataStart === "string" ? (p.dataStart as string) : undefined,
          beforeLabel: str(p.beforeLabel),
          afterLabel: str(p.afterLabel),
          caption: str(p.caption),
          beforeSrc: beforeMedia?.url ?? str(p.beforeImageUrl),
          afterSrc: afterMedia?.url ?? str(p.afterImageUrl),
          beforeAlt: beforeMedia?.alt ?? str(p.beforeAlt),
          afterAlt: afterMedia?.alt ?? str(p.afterAlt),
        }}
      />
    );
  },

  customer_logos: (p, ctx) => {
    const rawLogos = Array.isArray(p.logos) ? (p.logos as Array<Record<string, unknown>>) : [];
    const logos = rawLogos.map((l, i) => {
      const image = mediaOf(l.imageMediaId, ctx, l.name);
      return {
        id: str(l.id) ?? `logo-${i}`,
        name: str(l.name) ?? `Partner ${i + 1}`,
        imageUrl: image?.url ?? str(l.imageUrl),
        href: link(l.href, ctx),
      };
    });
    return (
      <CustomerLogos
        kicker={str(p.kicker)}
        subline={str(p.subline)}
        logos={logos.length > 0 ? logos : undefined}
      />
    );
  },

  video_hero: (p, ctx) => {
    const posterMedia = mediaOf(p.posterMediaId, ctx);
    const rawLinks = Array.isArray(p.navLinks) ? (p.navLinks as Array<Record<string, unknown>>) : [];
    const navLinks = rawLinks.map((l) => ({
      label: str(l.label) ?? "Link",
      href: link(l.href, ctx) ?? "/",
    }));
    return (
      <VideoHero
        videoSrc={str(p.videoSrc) ?? str(p.videoUrl)}
        posterSrc={posterMedia?.url ?? str(p.posterSrc) ?? str(p.posterImageUrl)}
        heading={str(p.heading)}
        subheading={str(p.subheading)}
        primaryCtaLabel={str(p.primaryCtaLabel)}
        primaryCtaHref={link(p.primaryCtaHref, ctx)}
        secondaryCtaLabel={str(p.secondaryCtaLabel)}
        secondaryCtaHref={link(p.secondaryCtaHref, ctx)}
        align={p.align === "center" ? "center" : "left"}
        brandName={str(p.brandName)}
        navLinks={navLinks.length > 0 ? navLinks : undefined}
        showNav={p.showNav !== false}
      />
    );
  },

  table_of_contents: (p) => {
    const heading = str(p.heading) ?? "TABLE OF CONTENTS";
    const rawItems = Array.isArray(p.items)
      ? (p.items as Array<{ label?: unknown; anchor?: unknown }>)
      : [];
    const items = rawItems
      .map((item, idx) => ({
        num: String(idx + 1).padStart(2, "0"),
        label: str(item.label) ?? "",
        anchor: str(item.anchor) ?? `#sec-${idx + 1}`,
      }))
      .filter((item) => item.label);
    if (!items.length) return null;
    return (
      <nav
        aria-label={heading}
        className="w-full rounded-xl border border-[#E6DFD5] bg-white p-6 flex flex-col gap-3"
      >
        <span className="text-xs font-semibold uppercase tracking-widest text-[#6B625C]">{heading}</span>
        <ol className="flex flex-col gap-2 text-sm">
          {items.map((item, idx) => (
            <li key={`${idx}-${item.anchor}`}>
              <a
                href={item.anchor}
                className="flex items-center gap-2.5 py-1 text-[#6B625C]! hover:text-[#4D0F28]! transition-colors"
              >
                <span className="font-mono text-xs text-[#4D0F28]">{item.num}</span>
                <span>{item.label}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    );
  },

  data_table: (p) => {
    const caption = str(p.caption);
    const csv = str(p.tableCsv);
    if (!csv) return null;
    const rows = csv
      .split(/\r?\n/)
      .map((line) => line.split("|").map((cell) => cell.trim()))
      .filter((cells) => cells.some(Boolean));
    if (rows.length < 2) return null;
    const headers = rows[0]!;
    const bodyRows = rows.slice(1);
    return (
      <div className="w-full space-y-2">
        {caption && <p className="text-xs font-semibold uppercase tracking-wider text-[#6B625C]">{caption}</p>}
        <div className="overflow-x-auto rounded-xl border border-[#E6DFD5] bg-white">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#F2ECE4] border-b border-[#E6DFD5] text-xs font-semibold uppercase text-[#6B625C]">
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={hIdx} className="px-5 py-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD5] text-sm text-[#6B625C]">
              {bodyRows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={cIdx === 0 ? "px-5 py-3 font-semibold text-[#1F1A17]" : "px-5 py-3"}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  },

  legal_document: (p) => {
    const heroTheme = p.heroTheme === "dark" ? "dark" : "light";
    const eyebrow = str(p.eyebrow) ?? "TRUST & DATA GOVERNANCE";
    const title = str(p.title) ?? "Privacy Policy";
    const subtitle = str(p.subtitle);
    const docBadge = str(p.docBadge);
    const effectiveDate = str(p.effectiveDate);
    const calloutTitle = str(p.calloutTitle);
    const calloutBody = str(p.calloutBody);
    const tocHeading = str(p.tocHeading) ?? "TABLE OF CONTENTS";
    const sidebarCardTheme = p.sidebarCardTheme === "primary" ? "primary" : "accent";
    const sidebarEyebrow = str(p.sidebarEyebrow);
    const sidebarText = str(p.sidebarText);
    const sidebarEmail = str(p.sidebarEmail);
    const rawSections = Array.isArray(p.sections)
      ? (p.sections as Array<{ tag?: unknown; title?: unknown; body?: unknown; tableCsv?: unknown }>)
      : [];
    const sections = rawSections
      .map((s, idx) => ({
        id: `legal-sec-${idx + 1}`,
        num: String(idx + 1).padStart(2, "0"),
        tag: str(s.tag),
        title: str(s.title) ?? `Section ${idx + 1}`,
        body: str(s.body) ?? "",
        tableCsv: str(s.tableCsv),
      }))
      .filter((s) => s.title);

    const parseCsvTable = (csv?: string) => {
      if (!csv) return null;
      const rows = csv
        .split(/\r?\n/)
        .map((line) => line.split("|").map((cell) => cell.trim()))
        .filter((cells) => cells.some(Boolean));
      if (rows.length < 2) return null;
      return { headers: rows[0]!, rows: rows.slice(1) };
    };

    const renderBody = (body: string) => {
      if (!body) return null;
      const chunks = body.split(/\r?\n\s*\r?\n/);
      return chunks.map((chunk, cIdx) => {
        const lines = chunk.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        const isList = lines.length > 0 && lines.every((l) => l.startsWith("- "));
        if (isList) {
          return (
            <ul key={cIdx} className="list-disc pl-5 flex flex-col gap-2 text-base leading-relaxed text-[#6B625C]">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{line.slice(2)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={cIdx} className="text-base leading-relaxed text-[#6B625C] text-pretty">
            {chunk}
          </p>
        );
      });
    };

    const isDarkHero = heroTheme === "dark";

    return (
      <div className="w-full" data-block="legal_document">
        {/* Hero Title Band */}
        <section
          className={
            isDarkHero
              ? "w-full border-b border-[#B89C82]/40 bg-[#3B281C] text-[#F6E1CE]"
              : "w-full border-b border-[#E6DFD5] bg-[#F2ECE4] text-[#1F1A17]"
          }
        >
          <div className="pt-container py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 flex flex-col gap-3">
              {(docBadge || effectiveDate) && (
                <div className="flex flex-wrap items-center gap-3 pb-1">
                  {docBadge && (
                    <span
                      className={
                        isDarkHero
                          ? "px-2.5 py-1 rounded border border-[#B89C82]/50 bg-[#533A2A] font-mono text-xs text-[#F6E1CE]"
                          : "px-2.5 py-1 rounded border border-[#E6DFD5] bg-white font-mono text-xs text-[#6B625C]"
                      }
                    >
                      {docBadge}
                    </span>
                  )}
                  {effectiveDate && (
                    <span className={isDarkHero ? "text-xs text-[#D6C0AA]" : "text-xs text-[#6B625C]"}>
                      {effectiveDate}
                    </span>
                  )}
                </div>
              )}
              {eyebrow && (
                <span
                  className={
                    isDarkHero
                      ? "text-xs font-semibold uppercase tracking-widest text-[#F6E1CE]"
                      : "text-xs font-semibold uppercase tracking-widest text-[#006E65]"
                  }
                >
                  {eyebrow}
                </span>
              )}
              <h1
                className={
                  isDarkHero
                    ? "font-heading text-3xl md:text-5xl font-semibold tracking-tight text-[#F6E1CE]"
                    : "font-heading text-3xl md:text-5xl font-semibold tracking-tight text-[#1F1A17]"
                }
              >
                {title}
              </h1>
              {subtitle && (
                <p
                  className={
                    isDarkHero
                      ? "text-base md:text-lg leading-relaxed text-[#D6C0AA] max-w-2xl text-pretty"
                      : "text-base md:text-lg leading-relaxed text-[#6B625C] max-w-2xl text-pretty"
                  }
                >
                  {subtitle}
                </p>
              )}
            </div>

            {(calloutTitle || calloutBody) && (
              <div
                className={
                  isDarkHero
                    ? "lg:col-span-4 rounded-xl border border-[#B89C82]/50 bg-[#533A2A] p-5 flex flex-col gap-2"
                    : "lg:col-span-4 rounded-xl border border-[#E6DFD5] bg-white p-5 flex flex-col gap-2"
                }
              >
                {calloutTitle && (
                  <div
                    className={
                      isDarkHero
                        ? "text-sm font-semibold text-[#F6E1CE]"
                        : "text-sm font-semibold text-[#006E65]"
                    }
                  >
                    {calloutTitle}
                  </div>
                )}
                {calloutBody && (
                  <p className={isDarkHero ? "text-sm leading-relaxed text-[#D6C0AA]" : "text-sm leading-relaxed text-[#6B625C]"}>
                    {calloutBody}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Main 2-Column Editorial Layout */}
        <div className="pt-container py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Sticky TOC & Desk Card */}
          <aside className="lg:col-span-4 flex flex-col gap-6 lg:sticky lg:top-24">
            <nav
              aria-label={tocHeading}
              className="rounded-xl border border-[#E6DFD5] bg-white p-6 flex flex-col gap-3"
            >
              <span className="text-xs font-semibold uppercase tracking-widest text-[#6B625C]">{tocHeading}</span>
              <ol className="flex flex-col gap-2 text-sm">
                {sections.map((s) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="flex items-center gap-2.5 py-1 text-[#6B625C]! hover:text-[#4D0F28]! transition-colors"
                    >
                      <span className="font-mono text-xs text-[#4D0F28]">{s.num}</span>
                      <span>{s.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            {(sidebarEyebrow || sidebarText || sidebarEmail) && (
              <div
                className={
                  sidebarCardTheme === "primary"
                    ? "rounded-xl bg-[#4D0F28] text-white p-6 flex flex-col gap-3"
                    : "rounded-xl bg-[#006E65] text-[#FBF6EF] p-6 flex flex-col gap-3"
                }
              >
                {sidebarEyebrow && (
                  <span
                    className={
                      sidebarCardTheme === "primary"
                        ? "text-xs font-semibold uppercase tracking-widest text-[#FFECEF]"
                        : "text-xs font-semibold uppercase tracking-widest text-[#F6E1CE]"
                    }
                  >
                    {sidebarEyebrow}
                  </span>
                )}
                {sidebarText && (
                  <p className={sidebarCardTheme === "primary" ? "text-sm text-[#FFECEF]" : "text-sm text-[#FBF6EF]/90"}>
                    {sidebarText}
                  </p>
                )}
                {sidebarEmail && (
                  <span
                    className={
                      sidebarCardTheme === "primary"
                        ? "font-mono text-xs text-white"
                        : "font-mono text-xs text-[#F6E1CE]"
                    }
                  >
                    {sidebarEmail}
                  </span>
                )}
              </div>
            )}
          </aside>

          {/* Right Column: Legal Sections */}
          <article className="lg:col-span-8 flex flex-col gap-10">
            {sections.map((s, idx) => {
              const table = parseCsvTable(s.tableCsv);
              const isLast = idx === sections.length - 1;
              return (
                <section
                  key={s.id}
                  id={s.id}
                  className={`flex flex-col gap-3 scroll-mt-24 ${isLast ? "" : "pb-8 border-b border-[#E6DFD5]"}`}
                >
                  {s.tag && <span className="font-mono text-xs text-[#4D0F28]">{s.tag}</span>}
                  <h2 className="font-heading text-2xl md:text-3xl font-semibold text-[#1F1A17]">{s.title}</h2>
                  {renderBody(s.body)}
                  {table && (
                    <div className="mt-2 overflow-x-auto rounded-xl border border-[#E6DFD5] bg-white">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-[#F2ECE4] border-b border-[#E6DFD5] text-xs font-semibold uppercase text-[#6B625C]">
                          <tr>
                            {table.headers.map((h, hIdx) => (
                              <th key={hIdx} className="px-5 py-3">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E6DFD5] text-sm text-[#6B625C]">
                          {table.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={cIdx === 0 ? "px-5 py-3 font-semibold text-[#1F1A17]" : "px-5 py-3"}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              );
            })}
          </article>
        </div>
      </div>
    );
  },

  // Only staff with the dedicated `content.html.write` permission can save this block (the API
  // checks), so its HTML is trusted like the theme's own markup.
  custom_html: (p) =>
    str(p.html) ? <div className="cms-html" dangerouslySetInnerHTML={{ __html: p.html as string }} /> : null,
};

async function ProductGridBlock({
  market,
  source,
  refHandle,
  limit,
  layout,
  cardStyle = "default",
}: {
  market: MarketRef;
  source: "category" | "collection";
  refHandle: string;
  limit: number;
  layout: GridLayout;
  cardStyle?: ProductCardStyle;
}) {
  const listing = await listProducts(market, { [source]: refHandle, pageSize: limit, facets: "0" }).catch(() => null);
  if (!listing?.items.length) return null;
  return (
    <ul className={layout.className} style={layout.style}>
      {listing.items.map((product, i) => (
        <ProductCard key={product.id} product={product} market={market} index={i} cardStyle={cardStyle} />
      ))}
    </ul>
  );
}

// Title and subtitle above a commerce block.
function blockHead(p: Record<string, unknown>) {
  const title = str(p.title);
  const subtitle = str(p.subtitle);
  if (!title && !subtitle) return null;
  return (
    <header className="block-grid__head">
      {title && <h2 className="h3">{title}</h2>}
      {subtitle && <p className="block-grid__sub">{subtitle}</p>}
    </header>
  );
}

type FrameProps = { motion: "swipe" | "scroll"; head: ReactNode; seconds: number; ctx: Ctx };

// Product cards in either carousel motion.
function ProductFrame({ motion, head, seconds, ctx, products }: FrameProps & { products: ProductSummary[] }) {
  const cards = products.map((product, i) => (
    <ProductCard key={product.id} product={product} market={ctx.market} index={i} />
  ));
  if (motion === "scroll") {
    return (
      <ScrollRail
        head={head}
        kind="products"
        count={products.length}
        label={ctx.labels.carousel.region}
        swipeHint={ctx.labels.carousel.swipe}
        items={cards}
      />
    );
  }
  return (
    <div className="cms-carousel-block">
      {head}
      <Carousel kind="products" items={cards} count={products.length} autoplaySeconds={seconds} labels={ctx.labels.carousel} />
    </div>
  );
}

async function ProductCarousel({
  filter,
  refHandle,
  limit,
  ...frame
}: FrameProps & { filter: string; refHandle: string; limit: number }) {
  const listing = await listProducts(frame.ctx.market, { [filter]: refHandle, pageSize: limit, facets: "0" }).catch(
    () => null,
  );
  if (!listing?.items.length) return null;
  return <ProductFrame {...frame} products={listing.items} />;
}

async function TrendingBlock({ market, title, limit }: { market: MarketRef; title: string; limit: number }) {
  const products = await getTrendingProducts(market, limit);
  if (!products.length) return null;
  return (
    <section className="section" data-testid="cms-trending">
      <h2 className="h3" style={{ marginBottom: "var(--space-5)" }}>
        {title}
      </h2>
      <ul className="product-grid">
        {products.map((product, i) => (
          <ProductCard key={product.id} product={product} market={market} index={i} />
        ))}
      </ul>
    </section>
  );
}

type BlogCardStyle = "editorial" | "tinted" | "frameless" | "overlay" | "typographic" | "headline_first";

const BLOG_GRID_COLS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
};

async function BlogGridBlock({
  market,
  category,
  cardStyle = "editorial",
  columns,
  count,
  showExcerpt,
  showDate,
  showAuthor,
  showCategory,
  showReadMore,
  cardTitleColor,
  cardTitleSize = "md",
}: {
  market: MarketRef;
  category?: string;
  cardStyle?: BlogCardStyle;
  columns: number;
  count: number;
  showExcerpt: boolean;
  showDate: boolean;
  showAuthor: boolean;
  showCategory: boolean;
  showReadMore: boolean;
  cardTitleColor?: string;
  cardTitleSize?: "sm" | "md" | "lg";
}) {
  const data = await listBlogPosts(market, {
    page: 1,
    pageSize: count,
    ...(category ? { category } : {}),
  });
  if (!data.items.length) return null;

  const titleSizeStyle =
    cardTitleSize === "sm"
      ? { fontSize: "1.125rem", lineHeight: "1.5rem" }
      : cardTitleSize === "lg"
        ? { fontSize: "1.625rem", lineHeight: "2.125rem" }
        : undefined;
  const headingStyle = (fallbackColor: string) => ({
    color: cardTitleColor ?? fallbackColor,
    ...titleSizeStyle,
  });

  const formatDate = (iso: string | null) =>
    iso
      ? new Intl.DateTimeFormat(market.locale === "bn" ? "bn-BD" : "en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        }).format(new Date(iso))
      : null;

  return (
    <div className={`grid gap-8 items-stretch ${BLOG_GRID_COLS[columns] ?? BLOG_GRID_COLS[3]}`}>
      {data.items.map((post) => {
        const postUrl = marketHref(market, `/blog/${post.slug}`);
        const catUrl = `${marketHref(market, "/blog")}?category=${encodeURIComponent(post.category)}`;
        const dateStr = showDate ? formatDate(post.publishedAt ?? post.createdAt) : null;
        const author = post.authorName || "Editorial Team";

        if (cardStyle === "tinted") {
          return (
            <article
              key={post.id}
              className="flex flex-col flex-1 justify-between bg-[#F2ECE4] border border-[#E6DFD5] rounded-xl p-5 gap-5"
            >
              <div className="flex flex-col gap-4">
                <Link
                  href={postUrl}
                  className="block aspect-[16/10] w-full overflow-hidden rounded-lg bg-white border border-[#E6DFD5]"
                >
                  {post.coverImage?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- media URL from storage
                    <img
                      src={post.coverImage.url}
                      alt={post.coverImage.alt ?? post.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-[#6B625C]">
                      {post.category || "Article"}
                    </div>
                  )}
                </Link>
                {(showCategory || showDate) && (
                  <div className="flex items-center justify-between gap-2">
                    {showCategory && post.category ? (
                      <Link
                        href={catUrl}
                        className="px-3 py-1 rounded-full bg-white border border-[#E6DFD5] text-xs font-semibold uppercase tracking-wider text-[#4D0F28]"
                      >
                        {post.category}
                      </Link>
                    ) : (
                      <span />
                    )}
                    <span className="text-xs text-[#6B625C] tabular-nums">{post.readingTimeMinutes} min read</span>
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  <h3 className="h4 leading-snug" style={headingStyle("#1F1A17")}>
                    <Link href={postUrl} className="hover:underline" style={{ color: "inherit" }}>
                      {post.title}
                    </Link>
                  </h3>
                  {showExcerpt && post.excerpt && (
                    <p className="text-sm text-[#6B625C] line-clamp-2">{post.excerpt}</p>
                  )}
                </div>
              </div>
              {(showAuthor || showReadMore) && (
                <footer className="flex items-center justify-between gap-3 pt-2">
                  <span className="text-sm text-[#6B625C]">{showAuthor ? author : ""}</span>
                  {showReadMore && (
                    <Link
                      href={postUrl}
                      className="inline-flex items-center justify-center px-4 py-2 rounded-lg border border-[#E6DFD5] bg-white text-[#1F1A17] text-sm font-semibold transition-colors hover:border-[#4D0F28] hover:text-[#4D0F28]"
                    >
                      Read Story →
                    </Link>
                  )}
                </footer>
              )}
            </article>
          );
        }

        if (cardStyle === "frameless") {
          return (
            <article key={post.id} className="group flex flex-col flex-1 justify-between gap-5">
              <div className="flex flex-col gap-4">
                <Link
                  href={postUrl}
                  className="relative block aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#E6DFD5] bg-[#F2ECE4]"
                >
                  {post.coverImage?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- media URL from storage
                    <img
                      src={post.coverImage.url}
                      alt={post.coverImage.alt ?? post.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-[#6B625C]">
                      {post.category || "Article"}
                    </div>
                  )}
                  {showCategory && post.category && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-white border border-[#E6DFD5] text-xs font-semibold uppercase tracking-wider text-[#4D0F28]">
                      {post.category}
                    </span>
                  )}
                </Link>
                <div className="flex flex-col gap-2">
                  {showDate && (
                    <div className="flex items-center gap-2 text-xs text-[#6B625C]">
                      {dateStr && <time dateTime={post.publishedAt ?? post.createdAt}>{dateStr}</time>}
                      {dateStr && <span aria-hidden="true">·</span>}
                      <span className="tabular-nums">{post.readingTimeMinutes} min read</span>
                    </div>
                  )}
                  <h3 className="h4 leading-snug transition-colors" style={headingStyle("#1F1A17")}>
                    <Link href={postUrl} className="hover:text-[#4D0F28]" style={{ color: "inherit" }}>
                      {post.title}
                    </Link>
                  </h3>
                  {showExcerpt && post.excerpt && (
                    <p className="text-sm text-[#6B625C] line-clamp-2">{post.excerpt}</p>
                  )}
                </div>
              </div>
              {(showAuthor || showReadMore) && (
                <footer className="flex items-center justify-between pt-3 border-t border-[#E6DFD5]">
                  <span className="text-sm text-[#6B625C]">{showAuthor ? author : ""}</span>
                  {showReadMore && (
                    <Link
                      href={postUrl}
                      className="text-sm font-semibold text-[#4D0F28] border-b border-[#4D0F28] pb-0.5 hover:text-[#3D021C] hover:border-[#3D021C] transition-colors"
                    >
                      Read Essay
                    </Link>
                  )}
                </footer>
              )}
            </article>
          );
        }

        if (cardStyle === "overlay") {
          return (
            <article
              key={post.id}
              className="relative flex flex-col flex-1 justify-end min-h-80 rounded-xl overflow-hidden border border-[#E6DFD5] bg-[#1F1A17]"
            >
              {post.coverImage?.url && (
                // eslint-disable-next-line @next/next/no-img-element -- media URL from storage
                <img
                  src={post.coverImage.url}
                  alt={post.coverImage.alt ?? post.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#1F1A17]/95 via-[#1F1A17]/70 to-transparent"
                aria-hidden="true"
              />
              <div className="relative z-10 flex flex-col gap-3 p-6">
                <div className="flex items-center gap-2 text-xs">
                  {showCategory && post.category && (
                    <span className="font-semibold uppercase tracking-wider text-[#FFECEF]">{post.category}</span>
                  )}
                  {showCategory && post.category && <span className="text-white" aria-hidden="true">·</span>}
                  <span className="text-white/90 tabular-nums">{post.readingTimeMinutes} min read</span>
                </div>
                <h3 className="h4 leading-snug" style={headingStyle("#FFFFFF")}>
                  <Link href={postUrl} className="hover:underline" style={{ color: "inherit" }}>
                    {post.title}
                  </Link>
                </h3>
                {showReadMore && (
                  <div className="pt-1">
                    <Link
                      href={postUrl}
                      className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-white text-[#1F1A17] text-sm font-semibold transition-colors hover:bg-[#4D0F28] hover:text-white"
                    >
                      Read Story →
                    </Link>
                  </div>
                )}
              </div>
            </article>
          );
        }

        if (cardStyle === "typographic") {
          return (
            <article
              key={post.id}
              className="flex flex-col flex-1 justify-between bg-white border border-[#E6DFD5] rounded-xl p-6 gap-6"
            >
              <div className="flex flex-col gap-3">
                {(showCategory || showDate) && (
                  <div className="flex items-center justify-between gap-2 text-xs">
                    {showCategory && post.category ? (
                      <Link href={catUrl} className="font-semibold uppercase tracking-wider text-[#4D0F28] hover:underline">
                        {post.category}
                      </Link>
                    ) : (
                      <span />
                    )}
                    <span className="text-[#6B625C] tabular-nums">{post.readingTimeMinutes} min read</span>
                  </div>
                )}
                <h3 className="h3 leading-snug" style={headingStyle("#1F1A17")}>
                  <Link href={postUrl} className="hover:underline" style={{ color: "inherit" }}>
                    {post.title}
                  </Link>
                </h3>
                {showExcerpt && post.excerpt && <p className="text-sm text-[#6B625C]">{post.excerpt}</p>}
              </div>
              {(showAuthor || showDate || showReadMore) && (
                <footer className="flex items-center justify-between pt-4 border-t border-[#E6DFD5]">
                  <div className="flex flex-col">
                    {showAuthor && <span className="text-sm text-[#1F1A17]">{author}</span>}
                    {dateStr && (
                      <time dateTime={post.publishedAt ?? post.createdAt} className="text-xs text-[#6B625C]">
                        {dateStr}
                      </time>
                    )}
                  </div>
                  {showReadMore && (
                    <Link href={postUrl} className="text-sm font-semibold text-[#4D0F28] hover:text-[#3D021C]">
                      Read →
                    </Link>
                  )}
                </footer>
              )}
            </article>
          );
        }

        if (cardStyle === "headline_first") {
          return (
            <article
              key={post.id}
              className="flex flex-col flex-1 justify-between bg-white border border-[#E6DFD5] rounded-xl p-5 gap-4"
            >
              <div className="flex flex-col gap-2">
                {(showCategory || showDate) && (
                  <div className="flex items-center justify-between gap-2 text-xs">
                    {showCategory && post.category ? (
                      <Link href={catUrl} className="font-semibold uppercase tracking-wider text-[#4D0F28] hover:underline">
                        {post.category}
                      </Link>
                    ) : (
                      <span />
                    )}
                    <span className="text-[#6B625C] tabular-nums">{post.readingTimeMinutes} min read</span>
                  </div>
                )}
                <h3 className="h4 leading-snug" style={headingStyle("#1F1A17")}>
                  <Link href={postUrl} className="hover:underline" style={{ color: "inherit" }}>
                    {post.title}
                  </Link>
                </h3>
              </div>
              <Link
                href={postUrl}
                className="block aspect-[16/10] w-full overflow-hidden rounded-lg bg-[#F2ECE4] border border-[#E6DFD5]"
              >
                {post.coverImage?.url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- media URL from storage
                  <img
                    src={post.coverImage.url}
                    alt={post.coverImage.alt ?? post.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-[#6B625C]">
                    {post.category || "Article"}
                  </div>
                )}
              </Link>
              <div className="flex flex-col gap-4">
                {showExcerpt && post.excerpt && (
                  <p className="text-sm text-[#6B625C] line-clamp-2">{post.excerpt}</p>
                )}
                {showReadMore && (
                  <Link
                    href={postUrl}
                    className="w-full inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#4D0F28] text-white text-sm font-semibold transition-colors hover:bg-[#3D021C]"
                  >
                    Read Full Article
                  </Link>
                )}
              </div>
            </article>
          );
        }

        // Default: Variation 1 (editorial)
        return (
          <article
            key={post.id}
            className="flex flex-col flex-1 bg-white border border-[#E6DFD5] rounded-xl overflow-hidden"
          >
            <Link href={postUrl} className="block aspect-[16/10] w-full overflow-hidden bg-[#F2ECE4]">
              {post.coverImage?.url ? (
                // eslint-disable-next-line @next/next/no-img-element -- media URL from storage
                <img
                  src={post.coverImage.url}
                  alt={post.coverImage.alt ?? post.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-[#6B625C]">
                  {post.category || "Article"}
                </div>
              )}
            </Link>
            <div className="flex flex-col flex-1 justify-between p-6 gap-5">
              <div className="flex flex-col gap-3">
                {(showCategory || showDate) && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#6B625C]">
                    {showCategory && post.category && (
                      <Link href={catUrl} className="font-semibold uppercase tracking-wider text-[#4D0F28] hover:underline">
                        {post.category}
                      </Link>
                    )}
                    {showCategory && post.category && dateStr && <span aria-hidden="true">·</span>}
                    {dateStr && <time dateTime={post.publishedAt ?? post.createdAt}>{dateStr}</time>}
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{post.readingTimeMinutes} min read</span>
                  </div>
                )}
                <h3 className="h4 leading-snug" style={headingStyle("#1F1A17")}>
                  <Link href={postUrl} className="hover:underline" style={{ color: "inherit" }}>
                    {post.title}
                  </Link>
                </h3>
                {showExcerpt && post.excerpt && (
                  <p className="text-sm text-[#6B625C] line-clamp-2">{post.excerpt}</p>
                )}
              </div>
              {(showAuthor || showReadMore) && (
                <footer className="flex items-center justify-between pt-4 border-t border-[#E6DFD5]">
                  <span className="text-sm text-[#6B625C]">{showAuthor ? author : ""}</span>
                  {showReadMore && (
                    <Link href={postUrl} className="text-sm font-semibold text-[#4D0F28] hover:text-[#3D021C]">
                      Read more →
                    </Link>
                  )}
                </footer>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

async function CollectionTiles({ market, handles }: { market: MarketRef; handles: string[] }) {
  const collections = (await Promise.all(handles.map((h) => getCollection(market, h).catch(() => null)))).filter(
    (c): c is NonNullable<typeof c> => !!c,
  );
  if (!collections.length) return null;
  return (
    <ul className="cms-tiles">
      {collections.map((c, i) => (
        <li key={c.id}>
          <Link className="cms-tile" href={marketHref(market, `/collections/${c.handle}`)}>
            <div className="cms-tile__media">
              <Media art={artFor(c.title)} tone={(["mid", "warm", "light"] as const)[i % 3]} alt="" decorative />
            </div>
            <span className="cms-tile__title">{c.title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const ACCORDION_DEMO_ITEMS = [
  {
    title: "Materials & Provenance",
    content:
      "Every textile is woven from unbleached Belgian flax and finished in small batches without synthetic softeners.",
  },
  {
    title: "Care & Washing Guide",
    content:
      "Machine wash cold on a gentle cycle with mild detergent, then line dry in shade to preserve natural fibers.",
  },
  {
    title: "Shipping & Returns",
    content:
      "Complimentary worldwide courier delivery on orders over $250, with 30-day returns in original packaging.",
  },
];

function Disclosures({
  title,
  variant,
  items: raw,
  titleKey,
  bodyKey,
  single,
}: {
  title?: string;
  variant?: "hairline" | "outlined" | "filled";
  items: unknown;
  titleKey: string;
  bodyKey: string;
  // one open at a time (native exclusive <details> via a shared name)
  single?: boolean;
}) {
  const rawList = items(raw);
  const mode = variant === "outlined" || variant === "filled" || variant === "hairline" ? variant : undefined;
  const list =
    rawList.length > 0
      ? rawList
      : mode
        ? ACCORDION_DEMO_ITEMS.map((d) => ({ [titleKey]: d.title, [bodyKey]: d.content }))
        : [];
  if (!list.length) return null;
  const group = single ? `acc-${list.length}-${String(list[0]?.[titleKey] ?? "").slice(0, 12)}` : undefined;

  if (!mode) {
    return (
      <section className="section pdp__details">
        {title && (
          <h2 className="h3" style={{ marginBottom: "var(--space-4)" }}>
            {title}
          </h2>
        )}
        {list.map((item, i) => (
          <details key={i} name={group}>
            <summary>
              {str(item[titleKey])}
              <Icon name="chevron" size="sm" className="disclosure__chevron" />
            </summary>
            <div style={{ paddingTop: "var(--space-3)" }}>
              <RichText value={item[bodyKey]} />
            </div>
          </details>
        ))}
      </section>
    );
  }

  return (
    <section className={`section acc acc--${mode}`} data-component-variant={mode}>
      {title && (
        <h2 className="h3" style={{ marginBottom: "var(--space-4)" }}>
          {title}
        </h2>
      )}
      <div className="acc__list">
        {list.map((item, i) => (
          <details key={i} name={group} className="acc__item" open={i === 0 ? true : undefined}>
            <summary>
              {mode === "filled" ? (
                <span className="acc__title-wrap">
                  <span className="acc__num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="acc__title">{str(item[titleKey])}</span>
                </span>
              ) : (
                <span className="acc__title">{str(item[titleKey])}</span>
              )}
              {mode === "hairline" ? (
                <span className="acc__plusminus" aria-hidden="true" />
              ) : (
                <Icon name="chevron" size="sm" className="acc__chevron" />
              )}
            </summary>
            <div className="acc__body">
              <RichText value={item[bodyKey]} />
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}

// A block aimed at signed-in shoppers, new visitors or segments, or an A/B variant: decided per
// visitor, inside its own Suspense boundary, so the rest of the page stays shared and cached.
// A variant shows only to visitors bucketed into it (assignments are read once per request) and
// reports the exposure from the browser when it does.
async function Targeted({ block, ctx }: { block: CmsBlock; ctx: Ctx }) {
  const experiment = experimentOf(block);
  const audience = personalAudience(block);
  const [assigned, visitor] = await Promise.all([
    experiment ? currentAssignments() : null,
    audience ? currentVisitor() : null,
  ]);
  if (experiment && (!assigned?.visitorId || !matchesExperiment(experiment, assigned.assignments))) return null;
  if (audience && !matchesAudience(audience, visitor!)) return null;
  const content = draw(block, ctx);
  if (!experiment || !assigned?.visitorId) return content;
  return (
    <>
      {content}
      <ExperimentExposure
        visitorId={assigned.visitorId}
        market={ctx.market}
        experimentKey={experiment.key}
        variant={experiment.variant}
      />
    </>
  );
}

function draw(block: CmsBlock, ctx: Ctx): ReactNode {
  const render = RENDERERS[block.type];
  if (!render) return null;
  const hide = block.settings?.hideOn ?? [];
  const content = render(block.props ?? {}, ctx, block.children ?? []);
  if (!block.id && !hide.length) return content;
  return (
    <div
      data-cms-block-id={block.id}
      className={hide.length ? hide.map((h) => `hide-on-${h}`).join(" ") : undefined}
    >
      {content}
    </div>
  );
}

function renderBlock(block: CmsBlock, ctx: Ctx): ReactNode {
  if (!RENDERERS[block.type]) return null;
  if (personalAudience(block) || experimentOf(block)) {
    return (
      <Suspense fallback={null}>
        <Targeted block={block} ctx={ctx} />
      </Suspense>
    );
  }
  return draw(block, ctx);
}

async function labelsFor() {
  const [t, r] = await Promise.all([getTranslations("cms"), getTranslations("recommendations")]);
  return {
    video: t("video"),
    carousel: { region: t("carousel"), previous: t("previous"), next: t("next"), swipe: t("swipe") },
    countdown: { days: t("days"), hours: t("hours"), minutes: t("minutes"), seconds: t("seconds"), ended: t("ended") },
    // filled in per block with the formatted end time
    countdownEnds: t.raw("endsOn") as string,
    newsletterConsent: t("newsletterConsent"),
    trending: r("trending"),
    recentlyViewed: r("recentlyViewed"),
  };
}

export async function RenderBlocks({
  blocks,
  market,
  refs,
}: {
  blocks: CmsBlock[];
  market: MarketRef;
  refs: PageRefs;
}) {
  const ctx: Ctx = { market, refs, labels: await labelsFor(), depth: 0 };
  return (
    <>
      <PreviewBlockHighlight />
      {blocks.map((block, i) => (
        <div key={block.id ?? i}>{renderBlock(block, ctx)}</div>
      ))}
    </>
  );
}

type StackElement = {
  kind?: string;
  text?: string;
  tag?: string;
  size?: string;
  fontStyle?: string;
  color?: string;
  tone?: string;
  author?: string;
  rows?: { label?: string; value?: string; href?: string }[];
  label?: string;
  href?: string;
  style?: string;
  buttonSize?: string;
};

const STACK_FONT_STYLE: Record<string, CSSProperties> = {
  serif: { fontFamily: "var(--font-heading)" },
  sans: { fontFamily: "var(--font-body)" },
  italic: { fontStyle: "italic" },
  mono: { fontFamily: "var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace)" },
};

const STACK_TEXT_SIZE: Record<string, string> = {
  xs: "0.75rem",
  sm: "0.875rem",
  md: "1rem",
  lg: "1.125rem",
  xl: "1.375rem",
};

function stackElStyle(el: StackElement, includeSize: boolean): CSSProperties | undefined {
  const s: CSSProperties = {
    ...(el.fontStyle && STACK_FONT_STYLE[el.fontStyle] ? STACK_FONT_STYLE[el.fontStyle] : {}),
    ...(el.color?.trim() ? { color: el.color.trim() } : {}),
    ...(includeSize && el.size && STACK_TEXT_SIZE[el.size] ? { fontSize: STACK_TEXT_SIZE[el.size] } : {}),
  };
  return Object.keys(s).length ? s : undefined;
}

function stackTag(raw: string | undefined, fallback: "p" | "h1" | "h2" | "h3" | "h4"): "p" | "h1" | "h2" | "h3" | "h4" {
  return raw === "p" || raw === "h1" || raw === "h2" || raw === "h3" || raw === "h4" ? raw : fallback;
}

// "Made to be *repaired,* not replaced." → words in stars become <em> (italic, brand colour);
// new lines become line breaks.
function accented(text: string): ReactNode {
  return text.split("\n").map((line, li) => (
    <span key={li}>
      {li > 0 && <br />}
      {line.split(/\*([^*]+)\*/).map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))}
    </span>
  ));
}

function StackPart({ el, ctx }: { el: StackElement; ctx: Ctx }) {
  const text = typeof el.text === "string" ? el.text.trim() : "";
  switch (el.kind) {
    case "eyebrow": {
      if (!text) return null;
      const Tag = stackTag(el.tag, "p");
      return (
        <Tag className="eyebrow" style={stackElStyle(el, true)}>
          {text}
        </Tag>
      );
    }
    case "heading": {
      if (!text) return null;
      const cls =
        el.size === "xs"
          ? "h4"
          : el.size === "sm"
            ? "h4"
            : el.size === "md"
              ? "h3"
              : el.size === "lg"
                ? "h2"
                : "display";
      const Tag = stackTag(el.tag, "h2");
      return (
        <Tag className={cls} style={stackElStyle(el, false)}>
          {accented(text)}
        </Tag>
      );
    }
    case "text": {
      const paragraphs = text
        .split(/\n\s*\n/)
        .map((t) => t.trim())
        .filter(Boolean);
      const cls =
        el.tone === "note"
          ? "cms-stack__note"
          : el.tone === "normal"
            ? "cms-stack__text"
            : "cms-stack__text cms-stack__text--muted";
      const Tag = stackTag(el.tag, "p");
      const st = stackElStyle(el, true);
      return (
        <>
          {paragraphs.map((t, i) => (
            <Tag key={i} className={cls} style={st}>
              {t}
            </Tag>
          ))}
        </>
      );
    }
    case "quote":
      return text ? (
        <blockquote className="cms-stack__quote" style={stackElStyle(el, true)}>
          <p>“{text}”</p>
          {el.author?.trim() && <footer>— {el.author.trim()}</footer>}
        </blockquote>
      ) : null;
    case "details": {
      const rows = (el.rows ?? []).filter((r) => r.label?.trim() || r.value?.trim());
      if (!rows.length) return null;
      return (
        <dl className="cms-stack__details">
          {rows.map((r, i) => {
            const target = link(r.href, ctx);
            return (
              <div key={i}>
                <dt>{r.label}</dt>
                <dd>{target ? <a href={target}>{r.value}</a> : r.value}</dd>
              </div>
            );
          })}
        </dl>
      );
    }
    case "button": {
      const target = link(el.href, ctx);
      const label = el.label?.trim();
      if (!target || !label) return null;
      const cls =
        el.style === "link"
          ? "cms-stack__link"
          : `btn ${el.style === "secondary" ? "btn--secondary" : "btn--primary"}${el.buttonSize === "lg" ? " btn--lg" : ""}`;
      return (
        <Link className={cls} href={target}>
          {label} <Icon name="arrow" size="sm" />
        </Link>
      );
    }
    default:
      return null;
  }
}
