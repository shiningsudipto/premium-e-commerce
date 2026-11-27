"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { DuskDesertArt, NightDesertArt } from "./before-after-art";

export interface BeforeAfterSliderProps {
  /**
   * Initial split percentage (0 to 100). Default is 50.
   * Can also be configured via data-start attribute.
   */
  initialSplit?: number;
  /**
   * Controlled split percentage (0 to 100).
   */
  split?: number;
  /**
   * Callback fired whenever the split position changes.
   */
  onSplitChange?: (split: number) => void;
  /**
   * Top 'before' layer content (clipped from 0 to split%).
   * Defaults to NightDesertArt if omitted.
   */
  beforeContent?: ReactNode;
  /**
   * Base 'after' layer content (full bleed underneath).
   * Defaults to DuskDesertArt if omitted.
   */
  afterContent?: ReactNode;
  /**
   * Image URL for 'before' layer (shorthand).
   */
  beforeSrc?: string;
  /**
   * Image URL for 'after' layer (shorthand).
   */
  afterSrc?: string;
  /**
   * Alt text for before image.
   */
  beforeAlt?: string;
  /**
   * Alt text for after image.
   */
  afterAlt?: string;
  /**
   * Label for the top-left 'before' badge. Default: "BEFORE".
   */
  beforeLabel?: string;
  /**
   * Label for the top-right 'after' badge. Default: "AFTER".
   */
  afterLabel?: string;
  /**
   * Optional caption rendered underneath the frame (e.g. "COLOR GRADE · DUSK → NIGHT").
   */
  caption?: string;
  /**
   * Accessible name for the slider grip.
   */
  ariaLabel?: string;
  /**
   * HTML data-start attribute for setting initial split split (e.g. 50 or 35).
   */
  "data-start"?: number | string;
  className?: string;
  /**
   * Aspect ratio utility or style. Default: "aspect-[16/11]".
   */
  aspectRatio?: string;
}

/**
 * Before/after comparison slider:
 * A relative overflow-hidden frame stacking two full-bleed layers
 * (a base 'after' layer + a top 'before' layer clipped to a tracking width),
 * a 2px #f6f1e7 vertical divider, and a 56px circular #f6f1e7 grip
 * (ew-resize, terra twin-caret glyphs, soft 0 8px 24px ink shadow).
 *
 * Pointer/touch drag maps x-position to a 0-100% clip width; the handle is focusable
 * (role=slider, tabindex 0) and Arrow Left/Right nudge the divider 2% for keyboard accessibility;
 * an optional data-start sets the initial split.
 */
export function BeforeAfterSlider({
  initialSplit,
  split: controlledSplit,
  onSplitChange,
  beforeContent,
  afterContent,
  beforeSrc,
  afterSrc,
  beforeAlt = "Before state",
  afterAlt = "After state",
  beforeLabel = "BEFORE",
  afterLabel = "AFTER",
  caption,
  ariaLabel = "Before and after comparison slider",
  "data-start": dataStartProp,
  className,
  aspectRatio = "aspect-[16/11]",
}: BeforeAfterSliderProps) {
  // Parse data-start or fallback to initialSplit or 50
  const parsedDataStart =
    dataStartProp !== undefined
      ? typeof dataStartProp === "number"
        ? dataStartProp
        : parseFloat(dataStartProp)
      : undefined;

  const defaultSplit =
    parsedDataStart !== undefined && !Number.isNaN(parsedDataStart)
      ? Math.max(0, Math.min(100, parsedDataStart))
      : initialSplit !== undefined
        ? Math.max(0, Math.min(100, initialSplit))
        : 50;

  const [internalSplit, setInternalSplit] = useState(defaultSplit);
  const [isDragging, setIsDragging] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const gripRef = useRef<HTMLDivElement>(null);

  const isControlled = controlledSplit !== undefined;
  const currentSplit = isControlled ? controlledSplit : internalSplit;

  const updateSplit = useCallback(
    (newVal: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(newVal * 10) / 10));
      if (!isControlled) {
        setInternalSplit(clamped);
      }
      onSplitChange?.(clamped);
    },
    [isControlled, onSplitChange],
  );

  const calculatePosition = useCallback(
    (clientX: number) => {
      const frame = frameRef.current;
      if (!frame) return;
      const rect = frame.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawX = clientX - rect.left;
      const pct = (rawX / rect.width) * 100;
      updateSplit(pct);
    },
    [updateSplit],
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    // Only respond to primary mouse button or touch/pen
    if (e.pointerType === "mouse" && e.button !== 0) return;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    calculatePosition(e.clientX);
    gripRef.current?.focus();
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    calculatePosition(e.clientX);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Element might have lost capture
    }
    setIsDragging(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    let handled = false;
    switch (e.key) {
      case "ArrowLeft":
      case "ArrowDown":
        updateSplit(currentSplit - 2);
        handled = true;
        break;
      case "ArrowRight":
      case "ArrowUp":
        updateSplit(currentSplit + 2);
        handled = true;
        break;
      case "PageDown":
        updateSplit(currentSplit - 10);
        handled = true;
        break;
      case "PageUp":
        updateSplit(currentSplit + 10);
        handled = true;
        break;
      case "Home":
        updateSplit(0);
        handled = true;
        break;
      case "End":
        updateSplit(100);
        handled = true;
        break;
    }
    if (handled) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  // Render before content (custom node, next/image, or built-in NightDesertArt)
  const renderedBefore = beforeContent ? (
    beforeContent
  ) : beforeSrc ? (
    <Image
      src={beforeSrc}
      alt={beforeAlt}
      fill
      sizes="(max-width: 768px) 100vw, 50vw"
      className="object-cover w-full h-full pointer-events-none select-none"
    />
  ) : (
    <NightDesertArt />
  );

  // Render after content (custom node, next/image, or built-in DuskDesertArt)
  const renderedAfter = afterContent ? (
    afterContent
  ) : afterSrc ? (
    <Image
      src={afterSrc}
      alt={afterAlt}
      fill
      sizes="(max-width: 768px) 100vw, 50vw"
      className="object-cover w-full h-full pointer-events-none select-none"
    />
  ) : (
    <DuskDesertArt />
  );

  return (
    <div className={cn("w-full flex flex-col items-center", className)}>
      {/* Outer interactive comparison container */}
      <div
        ref={frameRef}
        data-start={defaultSplit}
        className={cn(
          "relative overflow-hidden w-full select-none touch-none cursor-ew-resize rounded-2xl md:rounded-3xl shadow-xl bg-card border border-border/40",
          aspectRatio,
        )}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Base 'after' full-bleed layer */}
        <div className="absolute inset-0 w-full h-full overflow-hidden select-none pointer-events-none">
          {renderedAfter}
        </div>

        {/* Top 'before' full-bleed layer clipped to tracking width */}
        <div
          className="absolute inset-0 w-full h-full overflow-hidden select-none pointer-events-none will-change-[clip-path]"
          style={
            {
              clipPath: `inset(0 calc(100% - ${currentSplit}%) 0 0)`,
              WebkitClipPath: `inset(0 calc(100% - ${currentSplit}%) 0 0)`,
            } as CSSProperties
          }
        >
          {renderedBefore}
        </div>

        {/* Badges */}
        {beforeLabel && (
          <div className="absolute top-4 left-4 z-10 pointer-events-none">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full text-[11px] font-bold tracking-widest uppercase bg-white/85 text-[#2a2522] backdrop-blur-md shadow-sm border border-white/20">
              {beforeLabel}
            </span>
          </div>
        )}

        {afterLabel && (
          <div className="absolute top-4 right-4 z-10 pointer-events-none">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full text-[11px] font-bold tracking-widest uppercase bg-[#b85d38]/90 text-[#fbf6ef] backdrop-blur-md shadow-sm border border-white/20">
              {afterLabel}
            </span>
          </div>
        )}

        {/* 2px #f6f1e7 vertical divider line */}
        <div
          className="absolute top-0 bottom-0 pointer-events-none z-20 will-change-[left]"
          style={{
            left: `${currentSplit}%`,
            width: "2px",
            backgroundColor: "#f6f1e7",
            transform: "translateX(-50%)",
          }}
        />

        {/* 56px circular #f6f1e7 grip */}
        <div
          ref={gripRef}
          role="slider"
          tabIndex={0}
          aria-label={ariaLabel}
          aria-valuenow={Math.round(currentSplit)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuetext={`${Math.round(currentSplit)}% before, ${Math.round(100 - currentSplit)}% after`}
          onKeyDown={handleKeyDown}
          style={{
            left: `${currentSplit}%`,
            top: "50%",
            transform: "translate(-50%, -50%)",
            backgroundColor: "#f6f1e7",
            boxShadow: "0 8px 24px rgba(42, 37, 34, 0.22)",
          }}
          className={cn(
            "absolute z-30 w-14 h-14 rounded-full cursor-ew-resize select-none",
            "flex items-center justify-center outline-none transition-transform will-change-[left,transform]",
            "hover:scale-105 active:scale-95",
            "focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            isDragging && "scale-105",
          )}
        >
          {/* Terra twin-caret glyphs (⟨ ⟩) */}
          <svg
            className="w-5 h-5 pointer-events-none select-none text-[#b85d38]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="8 7 3 12 8 17" />
            <polyline points="16 7 21 12 16 17" />
          </svg>
        </div>
      </div>

      {/* Caption */}
      {caption && (
        <p className="mt-3.5 text-center text-xs tracking-widest font-mono text-muted-foreground uppercase select-none">
          {caption}
        </p>
      )}
    </div>
  );
}
