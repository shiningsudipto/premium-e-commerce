"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpenIcon, ExternalLinkIcon, PlusIcon, SearchIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "../../components/console-shell";
import { formatDateTime } from "../../lib/format";
import { notifyError, notifySaved } from "../../lib/notify";
import { errorMessage } from "../../store/api-errors";
import { useCreateAdminBlogPostMutation, useListAdminBlogPostsQuery } from "./blog-api";

const STATUS_BADGE: Record<"DRAFT" | "ACTIVE" | "ARCHIVED", { label: string; variant: "secondary" | "default" | "outline" }> = {
  DRAFT: { label: "Draft", variant: "secondary" },
  ACTIVE: { label: "Published", variant: "default" },
  ARCHIVED: { label: "Archived", variant: "outline" },
};

export function BlogListScreen() {
  const router = useRouter();
  const [status, setStatus] = useState<"ALL" | "DRAFT" | "ACTIVE">("ALL");
  const [search, setSearch] = useState("");
  const posts = useListAdminBlogPostsQuery(
    {
      ...(status !== "ALL" ? { status } : {}),
      ...(search.trim() ? { q: search.trim() } : {}),
    },
    { refetchOnMountOrArgChange: true },
  );

  return (
    <>
      <PageHeader
        title="Blog"
        description="Write and publish articles with rich formatting, cover images, categories, tags, and SEO."
        actions={<NewPostDialog onCreated={(id) => router.push(`/admin/blog/${id}`)} />}
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[14rem] flex-1 max-w-sm">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search posts by title, slug, or category…"
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={status} onValueChange={(v) => setStatus(v as "ALL" | "DRAFT" | "ACTIVE")}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All statuses</SelectItem>
            <SelectItem value="ACTIVE">Published</SelectItem>
            <SelectItem value="DRAFT">Draft</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {posts.error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{errorMessage(posts.error)}</AlertDescription>
        </Alert>
      )}

      {posts.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-lg" />
          ))}
        </div>
      ) : !posts.data?.length ? (
        <div className="rounded-xl border border-dashed p-10 text-center space-y-3">
          <BookOpenIcon className="mx-auto size-8 text-muted-foreground" />
          <p className="text-sm font-medium">No blog posts yet</p>
          <p className="text-xs text-muted-foreground">Create your first article to publish on `/blog`.</p>
        </div>
      ) : (
        <div className="divide-y rounded-lg border bg-card">
          {posts.data.map((post) => {
            const badge = STATUS_BADGE[post.status];
            return (
              <div key={post.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {post.coverImage?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- media URL from storage
                    <img
                      src={post.coverImage.url}
                      alt={post.coverImage.alt ?? post.title}
                      className="size-14 shrink-0 rounded-md border object-cover"
                    />
                  ) : (
                    <div className="flex size-14 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground">
                      <BookOpenIcon className="size-5" />
                    </div>
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/blog/${post.id}`} className="font-medium hover:underline truncate">
                        {post.title}
                      </Link>
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                      {post.category && <Badge variant="outline">{post.category}</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      /{post.slug} · {post.readingTimeMinutes} min read
                      {post.authorName ? ` · by ${post.authorName}` : ""} · updated {formatDateTime(post.updatedAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {post.status === "ACTIVE" && (
                    <Button size="sm" variant="ghost" nativeButton={false} render={<Link href={`/en-bd/blog/${post.slug}`} target="_blank" />}>
                      <ExternalLinkIcon className="size-3.5" /> View
                    </Button>
                  )}
                  <Button size="sm" variant="outline" nativeButton={false} render={<Link href={`/admin/blog/${post.id}`} />}>
                    Edit
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function NewPostDialog({ onCreated }: { onCreated: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [createPost, state] = useCreateAdminBlogPostMutation();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      const post = await createPost({
        title: title.trim(),
        ...(category.trim() ? { category: category.trim() } : {}),
      }).unwrap();
      notifySaved("Draft post created.");
      setOpen(false);
      setTitle("");
      setCategory("");
      onCreated(post.id);
    } catch (err) {
      notifyError(err);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm">
            <PlusIcon /> New post
          </Button>
        }
      />
      <DialogContent>
        <form className="space-y-4" onSubmit={(e) => void submit(e)}>
          <DialogHeader>
            <DialogTitle>New blog post</DialogTitle>
            <DialogDescription>Start with a title and optional category, then write your article with TipTap.</DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="blog-new-title">Title</FieldLabel>
            <Input
              id="blog-new-title"
              required
              placeholder="e.g. How to Care for Full-Grain Leather"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="blog-new-category">Category (optional)</FieldLabel>
            <Input
              id="blog-new-category"
              placeholder="e.g. Craftsmanship, Guides, News"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button type="submit" disabled={state.isLoading || !title.trim()}>
              {state.isLoading ? "Creating…" : "Create draft"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
