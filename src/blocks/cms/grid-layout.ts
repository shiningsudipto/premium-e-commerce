import type { CSSProperties } from "react";

// A product_grid block's layout: `columns` products per row on large screens (tablets show at
// most 3, phones 2) and `rows` rows, which together set how many products show. Blocks saved
// before the layout fields existed keep the shared 2 / 4 column grid and their `limit`.

export type GridLayout = { count: number; className: string; style?: CSSProperties };

const MAX_PRODUCTS = 48;
const clampInt = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : undefined;

export function gridLayout(p: Record<string, unknown>): GridLayout {
  const columns = clampInt(p.columns, 2, 6);
  const rows = clampInt(p.rows, 1, 8);
  if (columns === undefined || rows === undefined) {
    return { count: clampInt(p.limit, 1, MAX_PRODUCTS) ?? 8, className: "product-grid" };
  }
  return {
    count: Math.min(MAX_PRODUCTS, columns * rows),
    className: "product-grid product-grid--sized",
    style: { "--grid-cols": columns, "--grid-cols-md": Math.min(columns, 3) } as CSSProperties,
  };
}
