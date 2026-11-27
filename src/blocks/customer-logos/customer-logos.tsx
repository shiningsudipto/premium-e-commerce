import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { DEFAULT_PARTNER_MARKS, type PartnerMarkItem } from "./partner-marks";

export interface CustomerLogosProps {
  /**
   * Kicker line placed on its own centered row naming the social-proof intent.
   * Default: "Trusted by over 2,500+ modern teams and ateliers worldwide"
   */
  kicker?: string;
  /**
   * Very small optional sub-line directly beneath the kicker on its own centered row.
   */
  subline?: string;
  /**
   * List of partner marks. Defaults to exactly six unified vector marks.
   */
  logos?: PartnerMarkItem[];
  className?: string;
}

/**
 * Customer logos section/block:
 * One centered vertical stack inside a page-width container with comfortable side padding.
 * At the very top, a short centered kicker line on its own row naming the social-proof intent.
 * Below the kicker, a small vertical gap, then a centered single horizontal flex row of
 * exactly six partner marks that share one visual weight and read as one unified band.
 * On narrow viewports, the mark row wraps into additional centered rows while keeping even
 * horizontal spacing between items and consistent vertical gaps between wrapped lines.
 */
export function CustomerLogos({
  kicker = "Trusted by over 2,500+ modern teams and ateliers worldwide",
  subline,
  logos = DEFAULT_PARTNER_MARKS,
  className,
}: CustomerLogosProps) {
  // Enforce exactly six marks if using default or ensure non-empty
  const displayLogos = logos.length > 0 ? logos.slice(0, 6) : DEFAULT_PARTNER_MARKS;

  return (
    <section
      data-block="customer_logos"
      className={cn("w-full py-10 sm:py-14 lg:py-16 bg-background text-foreground", className)}
    >
      {/* Page-width container with comfortable side padding */}
      <div className="pt-container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* One centered vertical stack */}
        <div className="flex flex-col items-center text-center">
          {/* Centered kicker line on its own row naming social-proof intent */}
          {kicker && (
            <p className="text-xs sm:text-sm font-medium tracking-wider uppercase text-muted-foreground select-none">
              {kicker}
            </p>
          )}

          {/* Optional small sub-line directly beneath the kicker on its own centered row */}
          {subline && (
            <p className="mt-1.5 text-xs text-muted-foreground/80 max-w-lg select-none">
              {subline}
            </p>
          )}

          {/* Single horizontal flex row of marks sharing one visual weight; wraps cleanly on narrow viewports */}
          <div
            role="list"
            aria-label="Partner and customer logos"
            className={cn(
              "mt-7 sm:mt-9 w-full",
              "flex flex-wrap items-center justify-center",
              "gap-x-8 gap-y-6 sm:gap-x-12 sm:gap-y-8 lg:gap-x-16 xl:gap-x-20",
            )}
          >
            {displayLogos.map((item) => {
              const MarkComponent = item.component;

              const content = (
                <div
                  className={cn(
                    "flex items-center justify-center transition-all duration-200",
                    "text-foreground/60 hover:text-foreground opacity-75 hover:opacity-100",
                    "h-8 sm:h-9 max-w-[140px]",
                  )}
                  title={item.name}
                >
                  {MarkComponent ? (
                    <>
                      <span className="sr-only">{item.name}</span>
                      <MarkComponent />
                    </>
                  ) : item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-7 sm:h-8 w-auto max-w-[130px] object-contain grayscale hover:grayscale-0 transition-all"
                    />
                  ) : (
                    <span className="text-sm font-bold tracking-widest uppercase">
                      {item.name}
                    </span>
                  )}
                </div>
              );

              return (
                <div
                  key={item.id}
                  role="listitem"
                  className="flex items-center justify-center shrink-0"
                >
                  {item.href ? (
                    <Link
                      href={item.href}
                      target={item.href.startsWith("http") ? "_blank" : undefined}
                      rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
                      className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
                    >
                      {content}
                    </Link>
                  ) : (
                    content
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
