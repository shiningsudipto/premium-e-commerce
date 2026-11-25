import type { CSSProperties, ReactNode } from "react";

// The carousel block's "scroll" motion, on the same idea as the home page's story: on large
// screens the section pins under the header and the row of cards slides sideways as the page
// scrolls (CSS scroll-driven animation, no script; see .cms-rail in growth.css). Phones, tablets,
// reduced motion and browsers without scroll-driven animations get a swipeable snap row. When
// every card already fits, nothing pins.

export function ScrollRail({
  head,
  items,
  count,
  kind,
  label,
  swipeHint,
}: {
  // title and subtitle, kept in view while the section is pinned
  head?: ReactNode;
  // list items (slide cards or product cards)
  items: ReactNode;
  count: number;
  kind: "slides" | "products";
  label: string;
  swipeHint: string;
}) {
  const visible = kind === "products" ? 4 : 3;
  const moves = count > visible;
  return (
    <section
      className={`cms-rail cms-rail--${kind}${moves ? " cms-rail--moves" : ""}`}
      // scroll distance is set by how many cards start off-screen
      style={{ "--rail-hidden": Math.max(count - visible, 1), "--rail-visible": visible } as CSSProperties}
    >
      <div className="cms-rail__pin">
        {head}
        {moves && (
          <div className="cms-rail__meta" aria-hidden="true">
            <span className="cms-rail__progress">
              <span />
            </span>
            <span className="cms-rail__hint">{swipeHint}</span>
          </div>
        )}
        {/* focusable so keyboard users can scroll the row */}
        <div className="cms-rail__viewport" tabIndex={0} role="region" aria-label={label}>
          <ul className="cms-rail__track">{items}</ul>
        </div>
      </div>
    </section>
  );
}
