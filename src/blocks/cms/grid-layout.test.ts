import { describe, expect, it } from "vitest";
import { gridLayout } from "./grid-layout";

describe("product grid layout", () => {
  it("shows columns × rows products with the block's own column count", () => {
    const l = gridLayout({ columns: 5, rows: 3, limit: 8 });
    expect(l.count).toBe(15);
    expect(l.className).toContain("product-grid--sized");
    expect(l.style).toEqual({ "--grid-cols": 5, "--grid-cols-md": 3 });
  });

  it("keeps blocks saved before the layout fields on their limit and the shared grid", () => {
    expect(gridLayout({ limit: 12 })).toEqual({ count: 12, className: "product-grid" });
    expect(gridLayout({})).toEqual({ count: 8, className: "product-grid" });
  });

  it("clamps out-of-range values", () => {
    expect(gridLayout({ columns: 9, rows: 20 }).count).toBe(48);
    expect(gridLayout({ columns: 1, rows: 0 }).count).toBe(2);
    expect(gridLayout({ limit: 500 }).count).toBe(48);
  });
});
