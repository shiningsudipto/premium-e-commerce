import "server-only";
import { env } from "./env";
import type { MarketRef } from "./market";

export type BlogCoverImage = {
  id: string;
  url: string;
  alt: string | null;
  width: number | null;
  height: number | null;
};

export type StoreBlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: unknown;
  coverImageMediaId: string | null;
  coverImage: BlogCoverImage | null;
  authorName: string;
  category: string;
  tags: string[];
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  publishedAt: string | null;
  readingTimeMinutes: number;
  seo: { title?: string; description?: string } | null;
  createdAt: string;
  updatedAt: string;
};

export type BlogListResult = {
  items: StoreBlogPost[];
  total: number;
  page: number;
  pageSize: number;
  hasNext: boolean;
  hasPrev: boolean;
  categories: string[];
};

export async function listBlogPosts(
  market: MarketRef,
  params: { page?: number; pageSize?: number; category?: string; tag?: string; q?: string } = {},
): Promise<BlogListResult> {
  try {
    const qs = new URLSearchParams();
    if (params.page) qs.set("page", String(params.page));
    if (params.pageSize) qs.set("pageSize", String(params.pageSize));
    if (params.category) qs.set("category", params.category);
    if (params.tag) qs.set("tag", params.tag);
    if (params.q) qs.set("q", params.q);

    const res = await fetch(`${env.API_URL}/v1/store/blog/posts?${qs.toString()}`, {
      headers: {
        "x-market": market.market,
        "x-locale": market.locale,
      },
      next: { revalidate: 30 },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as BlogListResult;
  } catch {
    return { items: [], total: 0, page: 1, pageSize: 12, hasNext: false, hasPrev: false, categories: [] };
  }
}

export async function getBlogPost(
  market: MarketRef,
  slug: string,
): Promise<{ post: StoreBlogPost; related: StoreBlogPost[] } | null> {
  try {
    const res = await fetch(`${env.API_URL}/v1/store/blog/posts/${encodeURIComponent(slug)}`, {
      headers: {
        "x-market": market.market,
        "x-locale": market.locale,
      },
      next: { revalidate: 30 },
    });
    if (!res.ok) return null;
    return (await res.json()) as { post: StoreBlogPost; related: StoreBlogPost[] };
  } catch {
    return null;
  }
}
