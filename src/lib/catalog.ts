import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { ApiError, unwrap } from "../api/errors";
import { serverApi } from "../api/server";
import type { paths } from "../api/schema";
import { href } from "./links";
import type { MarketRef } from "./market";

// Catalog and navigation reads for storefront pages. Cached per market and revalidated by the
// tags premium-ec-backend's worker sends (products, product:handle:…, menu:…).

export type ProductSummary =
  paths["/v1/store/products"]["get"]["responses"]["200"]["content"]["application/json"]["items"][number];
export type ProductDetail =
  paths["/v1/store/products/{handle}"]["get"]["responses"]["200"]["content"]["application/json"];
export type ProductSort = NonNullable<NonNullable<paths["/v1/store/products"]["get"]["parameters"]["query"]>["sort"]>;

export type ProductListing = paths["/v1/store/products"]["get"]["responses"]["200"]["content"]["application/json"];
export type ListingApiQuery = NonNullable<paths["/v1/store/products"]["get"]["parameters"]["query"]> &
  Record<string, string | number | undefined>;
export type Category = paths["/v1/store/categories/{handle}"]["get"]["responses"]["200"]["content"]["application/json"];
export type CategoryNode =
  paths["/v1/store/categories"]["get"]["responses"]["200"]["content"]["application/json"][number];
export type Collection =
  paths["/v1/store/collections/{handle}"]["get"]["responses"]["200"]["content"]["application/json"];
export type CollectionSummary =
  paths["/v1/store/collections"]["get"]["responses"]["200"]["content"]["application/json"][number];

export async function getProducts(market: MarketRef, sort: ProductSort, pageSize: number) {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  try {
    const page = await unwrap(serverApi({ market }).GET("/v1/store/products", { params: { query: { sort, pageSize } } }));
    return page.items;
  } catch {
    return [];
  }
}

export async function getProduct(market: MarketRef, handle: string): Promise<ProductDetail | null> {
  "use cache";
  cacheTag(`product:handle:${handle}`, "products");
  cacheLife("hours");
  try {
    return await unwrap(serverApi({ market }).GET("/v1/store/products/{handle}", { params: { path: { handle } } }));
  } catch {
    return null;
  }
}

// Menus are stored as JSON the merchant edits; only well-formed items are rendered.
export type MenuLink = { label: string; href: string; children: MenuLink[] };
type RawMenuItem = { label?: unknown; type?: unknown; ref?: unknown; url?: unknown; children?: unknown };

const ROUTES: Record<string, string> = {
  page: "/pages/",
  product: "/products/",
};

export function toMenuLinks(items: unknown, market: MarketRef): MenuLink[] {
  if (!Array.isArray(items)) return [];
  return items.flatMap((raw: RawMenuItem) => {
    if (typeof raw?.label !== "string" || typeof raw.type !== "string") return [];
    let target: string | null = null;
    if (raw.type === "url" && typeof raw.url === "string") target = raw.url;
    else if (raw.type === "category" && typeof raw.ref === "string")
      target = href(market, `/products?category=${encodeURIComponent(raw.ref)}`);
    else if (raw.type === "collection" && typeof raw.ref === "string")
      target = href(market, `/products?collection=${encodeURIComponent(raw.ref)}`);
    else if (ROUTES[raw.type] && typeof raw.ref === "string") target = href(market, `${ROUTES[raw.type]}${raw.ref}`);
    if (!target) return [];
    return [{ label: raw.label, href: target, children: toMenuLinks(raw.children, market) }];
  });
}

export async function getMenu(market: MarketRef, handle: string): Promise<MenuLink[]> {
  "use cache";
  cacheTag(`menu:${handle}`);
  cacheLife("hours");
  try {
    const menu = await unwrap(serverApi({ market }).GET("/v1/store/menus/{handle}", { params: { path: { handle } } }));
    return toMenuLinks(menu.items, market);
  } catch {
    return [];
  }
}

// The colour option of a product, if it has one ("Color" or "Colour").
export function colourValues(product: Pick<ProductDetail, "options">): string[] {
  return product.options.find((o) => /^colou?r$/i.test(o.name))?.values ?? [];
}

// A listing page (PLP): products with facets for a category, collection or the whole catalog.
// The query object is part of the cache key, so each filter combination is cached on its own.
export async function listProducts(market: MarketRef, query: ListingApiQuery): Promise<ProductListing> {
  "use cache";
  cacheTag("products");
  cacheLife("minutes");
  try {
    return await unwrap(serverApi({ market }).GET("/v1/store/products", { params: { query } }));
  } catch {
    return { items: [], total: 0, facets: {} as any, page: 1, pageSize: 24, hasNext: false, hasPrev: false } as any;
  }
}

const notFoundAsNull = async <T>(load: () => Promise<T>): Promise<T | null> => {
  try {
    return await load();
  } catch {
    return null;
  }
};

export async function getCategory(market: MarketRef, handle: string): Promise<Category | null> {
  "use cache";
  cacheTag(`category:${handle}`, "categories");
  cacheLife("hours");
  return notFoundAsNull(() =>
    unwrap(serverApi({ market }).GET("/v1/store/categories/{handle}", { params: { path: { handle } } })),
  );
}

export async function getCategoryTree(market: MarketRef): Promise<CategoryNode[]> {
  "use cache";
  cacheTag("categories");
  cacheLife("hours");
  try {
    return await unwrap(serverApi({ market }).GET("/v1/store/categories"));
  } catch {
    return [];
  }
}

export async function getCollections(market: MarketRef): Promise<CollectionSummary[]> {
  "use cache";
  cacheTag("collections");
  cacheLife("hours");
  try {
    return await unwrap(serverApi({ market }).GET("/v1/store/collections"));
  } catch {
    return [];
  }
}

export async function getCollection(market: MarketRef, handle: string): Promise<Collection | null> {
  "use cache";
  cacheTag(`collection:${handle}`);
  cacheLife("hours");
  return notFoundAsNull(() =>
    unwrap(serverApi({ market }).GET("/v1/store/collections/{handle}", { params: { path: { handle } } })),
  );
}

export type Recommendations =
  paths["/v1/store/recommendations"]["get"]["responses"]["200"]["content"]["application/json"];
export type RecommendationPlacement = paths["/v1/store/recommendations"]["get"]["parameters"]["query"]["placement"];

// Recommendations for a product page (related, complete the look, frequently bought together).
// Shared by every visitor, so cached with the catalog under the product's tags;
// an API failure leaves the shelf out rather than breaking the page.
export async function getRecommendations(
  market: MarketRef,
  placement: RecommendationPlacement,
  productId: string,
  limit = 4,
): Promise<ProductSummary[]> {
  "use cache";
  cacheTag("products", `product:${productId}`);
  cacheLife("hours");
  try {
    const result = await unwrap(
      serverApi({ market }).GET("/v1/store/recommendations", { params: { query: { placement, productId, limit } } }),
    );
    return result.items;
  } catch {
    return [];
  }
}

// What's selling now (last 7 days), for the CMS "Recommendations" block. The same for every
// visitor, so cached with the catalog; an API failure leaves the block out.
export async function getTrendingProducts(market: MarketRef, limit = 8): Promise<ProductSummary[]> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  try {
    const result = await unwrap(
      serverApi({ market }).GET("/v1/store/recommendations", { params: { query: { placement: "trending", limit } } }),
    );
    return result.items;
  } catch {
    return [];
  }
}
