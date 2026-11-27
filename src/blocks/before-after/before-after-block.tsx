"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { BeforeAfterSlider, type BeforeAfterSliderProps } from "./before-after-slider";

export interface BeforeAfterBlockProps {
  eyebrow?: string;
  heading?: string;
  headingAccent?: string;
  description?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  promptToCopy?: string;
  sliderProps?: Partial<BeforeAfterSliderProps>;
  className?: string;
  specs?: Array<{ value: string; label: string }>;
}

const DEFAULT_PROMPT =
  "Before/after comparison slider: a relative overflow-hidden frame stacking two full-bleed layers (a base 'after' layer + a top 'before' layer clipped to a tracking width), a 2px #f6f1e7 vertical divider, and a 56px circular #f6f1e7 grip (ew-resize, terra twin-caret glyphs, soft 0 8px 24px ink shadow). Pointer/touch drag maps x-position to a 0-100% clip width; the handle is focusable (role=slider, tabindex 0) and Arrow Left/Right nudge the divider 2% for keyboard accessibility; an optional data-start sets the initial split.";

const DEFAULT_SPECS = [
  { value: "2px", label: "clean divider" },
  { value: "0 deps", label: "pure pointer events" },
  { value: "A11y", label: "keyboard ready" },
];

export function BeforeAfterBlock({
  eyebrow = "PROMPT LIBRARY · UI PATTERNS",
  heading = "Show the",
  headingAccent = "difference.",
  description = "A draggable before / after slider that puts two states of the same frame side by side. Drag the handle, and the second image wipes into view. One prompt, one component.",
  primaryCtaLabel = "Drag to compare",
  primaryCtaHref,
  secondaryCtaLabel = "Buy Now",
  secondaryCtaHref,
  promptToCopy = DEFAULT_PROMPT,
  sliderProps,
  className,
  specs = DEFAULT_SPECS,
}: BeforeAfterBlockProps) {
  const [copied, setCopied] = useState(false);
  const [split, setSplit] = useState<number | undefined>(sliderProps?.initialSplit ?? 50);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(promptToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard write failed (e.g. non-HTTPS iframe)
    }
  };

  const handleDemoSweep = () => {
    // Gentle back-and-forth demo animation
    setSplit(25);
    setTimeout(() => {
      setSplit(75);
      setTimeout(() => {
        setSplit(50);
      }, 400);
    }, 400);
  };

  return (
    <section
      data-block="before_after"
      className={cn("w-full py-12 md:py-20 lg:py-24 bg-background text-foreground", className)}
    >
      <div className="pt-container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 xl:gap-20 items-center">
          {/* Left Column: Editorial & Prompt info */}
          <div className="lg:col-span-5 flex flex-col items-start space-y-6 lg:space-y-8">
            {/* Eyebrow badge with sparkle */}
            {eyebrow && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-border/80 bg-background/90 text-muted-foreground text-xs font-semibold tracking-wider uppercase shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-[#b85d38]" />
                <span>{eyebrow}</span>
              </div>
            )}

            {/* Display Headline */}
            <h2 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold tracking-tight font-heading leading-[1.08] text-foreground">
              {heading}{" "}
              <span className="relative inline-block whitespace-nowrap">
                <span className="relative z-10">{headingAccent}</span>
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 left-0 right-0 h-2.5 sm:h-3 bg-[#b85d38]/20 -rotate-1 rounded-sm -z-0 pointer-events-none"
                />
              </span>
            </h2>

            {/* Lede paragraph */}
            {description && (
              <p className="text-muted-foreground text-base sm:text-lg leading-relaxed max-w-xl">
                {description}
              </p>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={handleDemoSweep}
                className={cn(
                  "inline-flex items-center gap-2.5 px-6 py-3 rounded-full font-medium text-sm transition-all duration-200",
                  "bg-[#2a2522] text-[#fbf6ef] hover:bg-[#3b281c] shadow-sm hover:shadow active:scale-98 cursor-pointer",
                )}
              >
                <span>{primaryCtaLabel}</span>
                <ArrowLeftRight className="w-4 h-4 opacity-80" />
              </button>

              {secondaryCtaHref ? (
                <Link
                  href={secondaryCtaHref}
                  className={cn(
                    "inline-flex items-center justify-center px-6 py-3 rounded-full font-medium text-sm transition-all duration-200",
                    "border border-border/80 bg-background hover:bg-card/80 text-foreground active:scale-98 cursor-pointer shadow-2xs",
                  )}
                >
                  {secondaryCtaLabel}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleCopy}
                  className={cn(
                    "inline-flex items-center justify-center px-6 py-3 rounded-full font-medium text-sm transition-all duration-200",
                    "border border-border/80 bg-background hover:bg-card/80 text-foreground active:scale-98 cursor-pointer shadow-2xs",
                  )}
                >
                  {copied ? (
                    <span className="text-emerald-700 font-semibold">Copied!</span>
                  ) : (
                    <span>{secondaryCtaLabel}</span>
                  )}
                </button>
              )}
            </div>

            {/* Spec row */}
            {specs.length > 0 && (
              <div className="pt-6 sm:pt-8 w-full border-t border-border/60">
                <dl className="grid grid-cols-3 gap-4">
                  {specs.map((item, idx) => (
                    <div key={idx} className="space-y-0.5">
                      <dt className="text-lg sm:text-xl font-bold font-heading text-foreground">
                        {item.value}
                      </dt>
                      <dd className="text-xs text-muted-foreground font-sans">
                        {item.label}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>

          {/* Right Column: Comparison Frame */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <BeforeAfterSlider
              split={split}
              onSplitChange={setSplit}
              caption="COLOR GRADE · DUSK → NIGHT"
              {...sliderProps}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
