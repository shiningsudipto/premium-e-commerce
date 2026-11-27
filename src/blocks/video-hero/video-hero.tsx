import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { VideoHeroNav, type HeroNavLink } from "./video-hero-nav";

export interface VideoHeroProps {
  /**
   * Autoplaying, looping video source URL.
   */
  videoSrc?: string;
  /**
   * Fallback poster image URL shown while the video loads or if video is unsupported.
   */
  posterSrc?: string;
  /**
   * Main heading on its own line.
   */
  heading?: string;
  /**
   * Supporting paragraph directly below the heading at a comfortable reading width.
   */
  subheading?: string;
  /**
   * Primary CTA button text (placed on the left).
   */
  primaryCtaLabel?: string;
  /**
   * Primary CTA link destination.
   */
  primaryCtaHref?: string;
  /**
   * Secondary CTA button text (placed on the right on the same baseline).
   */
  secondaryCtaLabel?: string;
  /**
   * Secondary CTA link destination.
   */
  secondaryCtaHref?: string;
  /**
   * Alignment for the bottom vertical stack: 'left' (default) or 'center'.
   */
  align?: "left" | "center";
  /**
   * Optional custom brand name or logo text for the top nav bar.
   */
  brandName?: string;
  /**
   * Optional navigation links for the top nav bar.
   */
  navLinks?: HeroNavLink[];
  /**
   * Whether to display the top overlay navigation bar. Default is true.
   */
  showNav?: boolean;
  className?: string;
  children?: ReactNode;
}

// High-quality atmospheric looping video and poster defaults
const DEFAULT_VIDEO =
  "https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-tailor-working-with-leather-and-tools-42776-large.mp4";
const DEFAULT_POSTER =
  "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1920&q=80";

/**
 * Full-viewport-height hero:
 * - Edge-to-edge background autoplaying, looping, muted video
 * - Semi-transparent dimming gradient layer for high readability
 * - Top overlay: horizontal navigation bar absolutely positioned at the top
 * - Bottom overlay: left-aligned or centered vertical stack anchored to the lower portion:
 *     1. Heading on its own line
 *     2. Supporting paragraph at comfortable reading width
 *     3. Horizontal row of two CTA buttons on the same baseline (primary left, secondary right)
 * - Narrow viewports: single-column stack preserved, nav compresses/collapses into mobile menu
 */
export function VideoHero({
  videoSrc = DEFAULT_VIDEO,
  posterSrc = DEFAULT_POSTER,
  heading = "Built for a lifetime of journeys.",
  subheading = "Every bag, briefcase, and wallet is handcrafted by master artisans in small batches from full-grain vegetable-tanned leather.",
  primaryCtaLabel = "Shop the Collection",
  primaryCtaHref = "/products",
  secondaryCtaLabel = "Explore Our Craft",
  secondaryCtaHref = "/pages/our-craft",
  align = "left",
  brandName = "ATELIER",
  navLinks,
  showNav = true,
  className,
}: VideoHeroProps) {
  const isCentered = align === "center";

  return (
    <section
      data-block="video_hero"
      aria-label={heading}
      className={cn(
        "relative w-full h-screen min-h-[100dvh] overflow-hidden bg-black text-white",
        className,
      )}
    >
      {/* Edge-to-edge Autoplaying, Looping, Muted Video Background */}
      <video
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        poster={posterSrc}
        className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
        aria-hidden="true"
      >
        <source src={videoSrc} type="video/mp4" />
      </video>

      {/* Semi-transparent Dimming Gradient Layer for Foreground Readability */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-10 bg-gradient-to-t from-black/85 via-black/45 to-black/35 pointer-events-none"
      />

      {/* Top Overlay: Horizontal Navigation Bar */}
      {showNav && (
        <VideoHeroNav
          storeName={brandName}
          links={navLinks}
        />
      )}

      {/* Bottom Overlay: Anchored Vertical Stack */}
      <div
        data-overlay="bottom-content"
        className="absolute bottom-0 left-0 right-0 z-20 pb-12 sm:pb-16 lg:pb-20 pointer-events-auto"
      >
        <div className="pt-container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            className={cn(
              "flex flex-col max-w-3xl",
              isCentered ? "items-center text-center mx-auto" : "items-start text-left",
            )}
          >
            {/* 1. Heading on its own line */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white font-heading leading-[1.06] drop-shadow-md">
              {heading}
            </h1>

            {/* 2. Supporting paragraph directly below at comfortable reading width */}
            {subheading && (
              <p
                className={cn(
                  "mt-4 sm:mt-6 text-base sm:text-lg lg:text-xl text-white/90 leading-relaxed font-sans drop-shadow-sm",
                  isCentered ? "max-w-2xl" : "max-w-2xl",
                )}
              >
                {subheading}
              </p>
            )}

            {/* 3. Horizontal row of two CTA buttons sitting side by side on the same baseline */}
            <div
              className={cn(
                "mt-7 sm:mt-9 flex flex-row items-baseline gap-4 sm:gap-5 flex-wrap",
                isCentered && "justify-center",
              )}
            >
              {/* Primary CTA on the left */}
              {primaryCtaLabel && primaryCtaHref && (
                <Link
                  href={primaryCtaHref}
                  className={cn(
                    "inline-flex items-center justify-center px-7 py-3.5 sm:px-8 sm:py-4 rounded-full font-semibold text-sm sm:text-base transition-all duration-200",
                    "bg-[#fbf6ef] text-[#2a2522] hover:bg-white shadow-xl hover:shadow-2xl active:scale-98 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                  )}
                >
                  {primaryCtaLabel}
                </Link>
              )}

              {/* Secondary CTA on the right */}
              {secondaryCtaLabel && secondaryCtaHref && (
                <Link
                  href={secondaryCtaHref}
                  className={cn(
                    "inline-flex items-center justify-center px-7 py-3.5 sm:px-8 sm:py-4 rounded-full font-semibold text-sm sm:text-base transition-all duration-200",
                    "border border-white/60 bg-white/10 hover:bg-white/20 text-white backdrop-blur-md active:scale-98 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                  )}
                >
                  {secondaryCtaLabel}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
