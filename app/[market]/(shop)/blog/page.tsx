import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Breadcrumbs } from "@/src/components/storefront/breadcrumbs";
import { listBlogPosts } from "@/src/lib/blog";
import { currentMarket } from "@/src/lib/current-market";
import { href } from "@/src/lib/links";

export const metadata: Metadata = {
  title: "Blog",
  description: "Stories, guides, and updates from our workshop.",
};

type SearchParams = Promise<{ page?: string; category?: string; tag?: string; q?: string }>;

export default function BlogIndexPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense>
      <BlogIndexBody searchParams={searchParams} />
    </Suspense>
  );
}

async function BlogIndexBody({ searchParams }: { searchParams: SearchParams }) {
  const [market, query] = await Promise.all([currentMarket(), searchParams]);
  const page = Math.max(1, Number(query.page) || 1);
  const category = query.category?.trim() || undefined;
  const tag = query.tag?.trim() || undefined;
  const q = query.q?.trim() || undefined;

  const data = await listBlogPosts(market, { page, pageSize: 12, category, tag, q });
  const blogRoot = href(market, "/blog");

  const formatDate = (iso: string | null) =>
    iso
      ? new Intl.DateTimeFormat(market.locale === "bn" ? "bn-BD" : "en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        }).format(new Date(iso))
      : null;

  return (
    <article className="pt-container">
      <header className="page-head">
        <Breadcrumbs items={[{ label: market.locale === "bn" ? "হোম" : "Home", href: href(market) }, { label: "Blog" }]} />
        <h1 className="h2">{market.locale === "bn" ? "ব্লগ" : "Journal & Blog"}</h1>
        <p className="lede muted">
          {market.locale === "bn"
            ? "গল্প, গাইড এবং নতুন আপডেট।"
            : "Stories, guides, and updates from our team."}
        </p>
      </header>

      <div className="section" style={{ paddingTop: 0 }}>
        {/* Search & Category filters */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={blogRoot}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                !category && !tag ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"
              }`}
            >
              All
            </Link>
            {data.categories.map((cat) => (
              <Link
                key={cat}
                href={`${blogRoot}?category=${encodeURIComponent(cat)}`}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  category?.toLowerCase() === cat.toLowerCase()
                    ? "bg-primary text-primary-foreground border-primary"
                    : "hover:bg-muted"
                }`}
              >
                {cat}
              </Link>
            ))}
          </div>

          <form action={blogRoot} method="get" className="flex items-center gap-2">
            {category && <input type="hidden" name="category" value={category} />}
            <input
              type="search"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search articles…"
              className="h-9 rounded-md border bg-background px-3 text-sm"
            />
            <button type="submit" className="btn btn--secondary">
              Search
            </button>
          </form>
        </div>

        {tag && (
          <p className="mb-6 text-sm text-muted-foreground">
            Filtering by tag: <strong>#{tag}</strong> ·{" "}
            <Link href={blogRoot} className="underline">
              Clear
            </Link>
          </p>
        )}

        {!data.items.length ? (
          <div className="rounded-xl border border-dashed p-12 text-center">
            <p className="text-base font-medium">No articles found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {q || category || tag ? "Try clearing your filters or searching for something else." : "Check back soon for new stories."}
            </p>
          </div>
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((post) => {
              const dateStr = formatDate(post.publishedAt ?? post.createdAt);
              return (
                <article key={post.id} className="group flex flex-col overflow-hidden rounded-xl border bg-card">
                  <Link href={href(market, `/blog/${post.slug}`)} className="block aspect-[16/10] overflow-hidden bg-muted">
                    {post.coverImage?.url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- media URL from storage
                      <img
                        src={post.coverImage.url}
                        alt={post.coverImage.alt ?? post.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-muted-foreground">
                        {post.category || "Article"}
                      </div>
                    )}
                  </Link>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {post.category && (
                        <Link
                          href={`${blogRoot}?category=${encodeURIComponent(post.category)}`}
                          className="font-medium uppercase tracking-wider text-primary hover:underline"
                        >
                          {post.category}
                        </Link>
                      )}
                      {post.category && dateStr && <span aria-hidden="true">·</span>}
                      {dateStr && <time dateTime={post.publishedAt ?? post.createdAt}>{dateStr}</time>}
                      <span aria-hidden="true">·</span>
                      <span>{post.readingTimeMinutes} min read</span>
                    </div>

                    <h2 className="h4 mb-2 leading-snug">
                      <Link href={href(market, `/blog/${post.slug}`)} className="hover:underline">
                        {post.title}
                      </Link>
                    </h2>

                    {post.excerpt && (
                      <p className="mb-4 line-clamp-3 flex-1 text-sm text-muted-foreground">{post.excerpt}</p>
                    )}

                    <div className="mt-auto flex items-center justify-between pt-3 text-xs text-muted-foreground border-t">
                      <span>{post.authorName || "Editorial Team"}</span>
                      <Link href={href(market, `/blog/${post.slug}`)} className="font-medium text-foreground hover:underline">
                        Read more →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {(data.hasPrev || data.hasNext) && (
          <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Blog pagination">
            {data.hasPrev && (
              <Link
                href={`${blogRoot}?page=${page - 1}${category ? `&category=${encodeURIComponent(category)}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                className="btn btn--secondary"
              >
                ← Previous
              </Link>
            )}
            <span className="text-sm text-muted-foreground">Page {data.page}</span>
            {data.hasNext && (
              <Link
                href={`${blogRoot}?page=${page + 1}${category ? `&category=${encodeURIComponent(category)}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                className="btn btn--secondary"
              >
                Next →
              </Link>
            )}
          </nav>
        )}
      </div>
    </article>
  );
}
