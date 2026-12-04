import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/src/components/storefront/breadcrumbs";
import { RichText } from "@/src/components/storefront/rich-text";
import { getBlogPost } from "@/src/lib/blog";
import { currentMarket } from "@/src/lib/current-market";
import { href } from "@/src/lib/links";

type Props = { params: Promise<{ market: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [market, { slug }] = await Promise.all([currentMarket(), params]);
  const data = await getBlogPost(market, slug);
  if (!data) return {};
  const { post } = data;
  return {
    title: post.seo?.title || post.title,
    description: post.seo?.description || post.excerpt || undefined,
    alternates: { canonical: href(market, `/blog/${post.slug}`) },
    openGraph: post.coverImage?.url ? { images: [post.coverImage.url] } : undefined,
  };
}

export default function BlogPostPage({ params }: Props) {
  return (
    <Suspense>
      <BlogPostBody params={params} />
    </Suspense>
  );
}

async function BlogPostBody({ params }: Props) {
  const [market, { slug }] = await Promise.all([currentMarket(), params]);
  const data = await getBlogPost(market, slug);
  if (!data) notFound();

  const { post, related } = data;
  const blogRoot = href(market, "/blog");
  const dateStr = new Intl.DateTimeFormat(market.locale === "bn" ? "bn-BD" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(post.publishedAt ?? post.createdAt));

  return (
    <article className="pt-container">
      <header className="page-head">
        <Breadcrumbs
          items={[
            { label: market.locale === "bn" ? "হোম" : "Home", href: href(market) },
            { label: "Blog", href: blogRoot },
            { label: post.title },
          ]}
        />
        <div className="mx-auto max-w-3xl space-y-3">
          {post.category && (
            <Link
              href={`${blogRoot}?category=${encodeURIComponent(post.category)}`}
              className="inline-block text-xs font-semibold uppercase tracking-widest text-primary hover:underline"
            >
              {post.category}
            </Link>
          )}
          <h1 className="h2">{post.title}</h1>
          {post.excerpt && <p className="lede muted">{post.excerpt}</p>}
          <p className="text-sm text-muted-foreground">
            {post.authorName || "Editorial Team"} ·{" "}
            <time dateTime={post.publishedAt ?? post.createdAt}>{dateStr}</time> · {post.readingTimeMinutes} min read
          </p>
        </div>
      </header>

      <div className="section" style={{ paddingTop: 0 }}>
        <div className="mx-auto max-w-3xl space-y-8">
          {post.coverImage?.url && (
            <figure className="overflow-hidden rounded-xl border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element -- media URL from storage */}
              <img
                src={post.coverImage.url}
                alt={post.coverImage.alt ?? post.title}
                className="w-full max-h-[28rem] object-cover"
              />
            </figure>
          )}

          <RichText value={post.content} className="prose max-w-none" />

          {post.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t pt-6">
              <span className="text-xs font-medium text-muted-foreground">Tags:</span>
              {post.tags.map((t) => (
                <Link
                  key={t}
                  href={`${blogRoot}?tag=${encodeURIComponent(t)}`}
                  className="rounded-full border px-3 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  #{t}
                </Link>
              ))}
            </div>
          )}
        </div>

        {related.length > 0 && (
          <section className="mt-16 border-t pt-12">
            <h2 className="h3 mb-6">More from the blog</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={href(market, `/blog/${item.slug}`)}
                  className="group block overflow-hidden rounded-xl border bg-card"
                >
                  {item.coverImage?.url && (
                    // eslint-disable-next-line @next/next/no-img-element -- media URL from storage
                    <img
                      src={item.coverImage.url}
                      alt={item.coverImage.alt ?? item.title}
                      className="aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  )}
                  <div className="p-4">
                    <h3 className="font-medium group-hover:underline">{item.title}</h3>
                    {item.excerpt && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.excerpt}</p>}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
