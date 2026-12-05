"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

// The page-builder blocks that need the browser: carousel, countdown and tabs. Each renders a
// complete, usable version on the server (prerendered, cacheable) and adds behaviour after
// hydration, so nothing reads the clock or randomness while the page is prerendered.

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export type Slide = { key: string; content: ReactNode; label: string };

// Horizontal scroll-snap slides with previous/next buttons. Touch screens swipe natively; with a
// mouse the track can also be dragged. Autoplay (if set) pauses on hover, focus and for visitors
// who prefer reduced motion. `slides` are wrapped in list items here; `items` are list items
// already (product cards).
export function Carousel({
  slides,
  items,
  count,
  kind = "slides",
  autoplaySeconds,
  labels,
}: {
  slides?: Slide[];
  items?: ReactNode;
  count?: number;
  kind?: "slides" | "products";
  autoplaySeconds: number;
  labels: { region: string; previous: string; next: string };
}) {
  const track = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  // mouse drag: where it started, and whether it moved far enough to count as a drag (then the
  // click that ends it mustn't follow a link)
  const drag = useRef<{ x: number; left: number; moved: boolean; pointer: number } | null>(null);
  const suppressClick = useRef(false);
  const total = slides?.length ?? count ?? 0;

  const go = (next: number) => {
    const el = track.current;
    if (!el || !total) return;
    const target = (next + total) % total;
    const child = el.children[target] as HTMLElement | undefined;
    if (child) el.scrollTo({ left: child.offsetLeft, behavior: reducedMotion() ? "auto" : "smooth" });
    setIndex(target);
  };

  // the slide nearest the start, after a swipe or drag
  const nearest = () => {
    const el = track.current;
    if (!el) return 0;
    let best = 0;
    let bestDist = Infinity;
    Array.from(el.children).forEach((c, i) => {
      const d = Math.abs((c as HTMLElement).offsetLeft - el.scrollLeft);
      if (d < bestDist) [best, bestDist] = [i, d];
    });
    return best;
  };

  useEffect(() => {
    if (!autoplaySeconds || paused || reducedMotion() || total < 2) return;
    const timer = setInterval(() => go(index + 1), autoplaySeconds * 1000);
    return () => clearInterval(timer);
  });

  const endDrag = () => {
    const d = drag.current;
    const el = track.current;
    drag.current = null;
    if (!d || !el) return;
    delete el.dataset.dragging;
    if (d.moved) {
      suppressClick.current = true;
      go(nearest());
    }
  };

  return (
    <section
      className={`cms-carousel cms-carousel--${kind}`}
      aria-roledescription="carousel"
      aria-label={labels.region}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <ul
        className="cms-carousel__track"
        ref={track}
        onScroll={() => !drag.current && setIndex(nearest())}
        onDragStart={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || e.button !== 0 || !track.current) return;
          drag.current = { x: e.clientX, left: track.current.scrollLeft, moved: false, pointer: e.pointerId };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          const el = track.current;
          if (!d || !el) return;
          const dx = e.clientX - d.x;
          if (!d.moved && Math.abs(dx) > 5) {
            d.moved = true;
            // capture only once it's a real drag, so a plain click still reaches the link
            el.setPointerCapture(d.pointer);
            el.dataset.dragging = "";
          }
          if (d.moved) el.scrollLeft = d.left - dx;
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(e) => {
          if (!suppressClick.current) return;
          suppressClick.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        {slides
          ? slides.map((s, i) => (
              <li
                key={s.key}
                className="cms-carousel__slide"
                aria-roledescription="slide"
                aria-label={`${i + 1} / ${slides.length}: ${s.label}`}
              >
                {s.content}
              </li>
            ))
          : items}
      </ul>
      {total > 1 && (
        <div className="cms-carousel__nav">
          <button type="button" className="icon-btn" aria-label={labels.previous} onClick={() => go(index - 1)}>
            ‹
          </button>
          <button type="button" className="icon-btn" aria-label={labels.next} onClick={() => go(index + 1)}>
            ›
          </button>
        </div>
      )}
    </section>
  );
}

function remaining(endsAt: number, now: number) {
  const s = Math.max(0, Math.floor((endsAt - now) / 1000));
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
    done: s === 0,
  };
}

// A countdown to `endsAt`. The server renders the heading and the end time; the live numbers
// start after hydration. When it ends it hides itself or shows the "ended" text.
export type CountdownStyle = "boxed" | "tinted" | "burgundy" | "arc_rings" | "dotted_rings" | "classic";

const ARC_CIRCUMFERENCE = 2 * Math.PI * 42;

export function Countdown({
  heading,
  eyebrow,
  style = "classic",
  ctaLabel,
  ctaHref,
  endsAt,
  hideWhenDone,
  endsLabel,
  labels,
}: {
  heading: string;
  eyebrow?: string;
  style?: CountdownStyle;
  ctaLabel?: string;
  ctaHref?: string;
  endsAt: string;
  hideWhenDone: boolean;
  endsLabel: string;
  labels: { days: string; hours: string; minutes: string; seconds: string; ended: string };
}) {
  const end = Date.parse(endsAt);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock is only read after hydration
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const left = now === null ? null : remaining(end, now);
  if (left?.done && hideWhenDone) return null;

  if (style === "classic") {
    return (
      <section className="cms-countdown" aria-label={heading}>
        <h2 className="h3">{heading}</h2>
        {left === null ? (
          <p className="muted">{endsLabel}</p>
        ) : left.done ? (
          <p className="muted">{labels.ended}</p>
        ) : (
          <p className="cms-countdown__clock" role="timer" aria-live="off">
            {(["days", "hours", "minutes", "seconds"] as const).map((unit) => (
              <span key={unit} className="cms-countdown__unit">
                <strong>{String(left[unit]).padStart(2, "0")}</strong>
                <span>{labels[unit]}</span>
              </span>
            ))}
          </p>
        )}
      </section>
    );
  }

  const units = [
    { key: "days" as const, label: labels.days, max: 30, dots: 24 },
    { key: "hours" as const, label: labels.hours, max: 24, dots: 12 },
    { key: "minutes" as const, label: labels.minutes, max: 60, dots: 24 },
    { key: "seconds" as const, label: labels.seconds, max: 60, dots: 24 },
  ];

  const statusText = left === null ? endsLabel : left.done ? labels.ended : null;

  return (
    <article className={`cd-v cd-v--${style}`} data-component-variant={style} aria-label={heading}>
      {style === "arc_rings" ? (
        <div className="cd-v__top">
          <div className="cd-v__head">
            {eyebrow && <span className="cd-v__eyebrow">{eyebrow}</span>}
            <h3 className="cd-v__heading">{heading}</h3>
          </div>
          {ctaHref && ctaLabel && (
            <a href={ctaHref} className="cd-v__top-link">
              {ctaLabel}
            </a>
          )}
        </div>
      ) : style === "dotted_rings" ? (
        <div className="cd-v__top">
          <span className="cd-v__eyebrow">{eyebrow || "COUNTDOWN"}</span>
          <span className="cd-v__sub">{heading}</span>
        </div>
      ) : (
        <div className="cd-v__head">
          {eyebrow && <span className="cd-v__eyebrow">{eyebrow}</span>}
          <h3 className="cd-v__heading">{heading}</h3>
        </div>
      )}

      {statusText ? (
        <p className="cd-v__status">{statusText}</p>
      ) : left ? (
        style === "tinted" ? (
          <div className="cd-v__row" role="timer" aria-live="off">
            {units.map((u, idx) => (
              <span key={u.key} style={{ display: "contents" }}>
                {idx > 0 && (
                  <span className="cd-v__sep" aria-hidden="true">
                    :
                  </span>
                )}
                <div className={`cd-v__unit${u.key === "seconds" ? " cd-v__unit--secs" : ""}`}>
                  <span className="cd-v__val">{String(left[u.key]).padStart(2, "0")}</span>
                  <span className="cd-v__lbl">{u.label}</span>
                </div>
              </span>
            ))}
          </div>
        ) : style === "arc_rings" ? (
          <div className="cd-v__rings" role="timer" aria-live="off">
            {units.map((u) => {
              const ratio = Math.max(0, Math.min(1, left[u.key] / u.max));
              const offset = ARC_CIRCUMFERENCE * (1 - ratio);
              return (
                <div key={u.key} className="cd-v__ring">
                  <svg viewBox="0 0 100 100" className="cd-v__svg" aria-hidden="true">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="3" className="cd-v__track" />
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeDasharray={ARC_CIRCUMFERENCE.toFixed(2)}
                      strokeDashoffset={offset.toFixed(2)}
                      className="cd-v__arc"
                    />
                  </svg>
                  <div className="cd-v__center">
                    <span className="cd-v__val">{String(left[u.key]).padStart(2, "0")}</span>
                    <span className="cd-v__lbl">{u.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : style === "dotted_rings" ? (
          <div className="cd-v__dials" role="timer" aria-live="off">
            {units.map((u) => {
              const ratio = Math.max(0, Math.min(1, left[u.key] / u.max));
              const activeCount = Math.round(ratio * u.dots);
              return (
                <div key={u.key} className="cd-v__dial-col">
                  <div className="cd-v__dial">
                    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
                      {Array.from({ length: u.dots }, (_, i) => {
                        const angle = (i / u.dots) * 2 * Math.PI - Math.PI / 2;
                        const cx = (50 + 42 * Math.cos(angle)).toFixed(2);
                        const cy = (50 + 42 * Math.sin(angle)).toFixed(2);
                        return (
                          <circle
                            key={i}
                            cx={cx}
                            cy={cy}
                            r={u.dots === 12 ? "3.2" : "2.2"}
                            fill="currentColor"
                            className={i < activeCount ? "cd-v__dot--on" : "cd-v__dot--off"}
                          />
                        );
                      })}
                    </svg>
                    <span className="cd-v__val">{String(left[u.key]).padStart(2, "0")}</span>
                  </div>
                  <span className="cd-v__lbl">{u.label}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="cd-v__grid" role="timer" aria-live="off">
            {units.map((u) => (
              <div key={u.key} className="cd-v__tile">
                <span className="cd-v__val">{String(left[u.key]).padStart(2, "0")}</span>
                <span className="cd-v__lbl">{u.label}</span>
              </div>
            ))}
          </div>
        )
      ) : null}

      {(style === "boxed" || style === "tinted" || style === "burgundy") && ctaHref && ctaLabel && (
        <a
          href={ctaHref}
          className={`cd-v__cta cd-v__cta--${style === "tinted" ? "secondary" : style === "burgundy" ? "light" : "primary"}`}
        >
          {ctaLabel}
        </a>
      )}
    </article>
  );
}

// Tabs with the WAI-ARIA pattern (arrow keys, Home/End). Every panel is in the HTML, so the content
// is there for search engines and before scripts load.
export type TabsStyle = "underline" | "pill" | "classic";

export function Tabs({
  items,
  style = "classic",
}: {
  items: { title: string; heading?: string; content: ReactNode }[];
  style?: TabsStyle;
}) {
  const id = useId();
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const last = items.length - 1;
    const next =
      e.key === "ArrowRight"
        ? active === last
          ? 0
          : active + 1
        : e.key === "ArrowLeft"
          ? active === 0
            ? last
            : active - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    refs.current[next]?.focus();
  };

  if (style === "classic") {
    return (
      <div className="cms-tabs">
        <div role="tablist" className="cms-tabs__list">
          {items.map((item, i) => (
            <button
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={i === active}
              aria-controls={`${id}-panel-${i}`}
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              onKeyDown={onKey}
            >
              {item.title}
            </button>
          ))}
        </div>
        {items.map((item, i) => (
          <div
            key={i}
            role="tabpanel"
            id={`${id}-panel-${i}`}
            aria-labelledby={`${id}-tab-${i}`}
            hidden={i !== active}
            tabIndex={0}
            className="cms-tabs__panel"
          >
            {item.heading && <h3 className="tabs-v__heading">{item.heading}</h3>}
            {item.content}
          </div>
        ))}
      </div>
    );
  }

  return (
    <section className={`tabs-v tabs-v--${style}`} data-component-variant={style}>
      <div role="tablist" className="tabs-v__list">
        {items.map((item, i) => (
          <button
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            className="tabs-v__tab"
            id={`${id}-tab-${i}`}
            aria-selected={i === active}
            aria-controls={`${id}-panel-${i}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={onKey}
          >
            {item.title}
          </button>
        ))}
      </div>
      <div>
        {items.map((item, i) => (
          <div
            key={i}
            role="tabpanel"
            id={`${id}-panel-${i}`}
            aria-labelledby={`${id}-tab-${i}`}
            hidden={i !== active}
            tabIndex={0}
            className="tabs-v__body"
          >
            {item.heading && <h3 className="tabs-v__heading">{item.heading}</h3>}
            {item.content}
          </div>
        ))}
      </div>
    </section>
  );
}
