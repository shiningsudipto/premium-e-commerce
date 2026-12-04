"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, ExternalLinkIcon, GlobeIcon, ImageIcon, Trash2Icon, UploadIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { RichTextEditor } from "../../components/rich-text-editor";
import { ConfirmDialog } from "../../components/confirm-dialog";
import { PageHeader } from "../../components/console-shell";
import { MediaLibraryDialog } from "../../components/media-library-dialog";
import { AiBlogButton } from "./ai-blog-button";
import { formatDateTime } from "../../lib/format";
import { notifyError, notifySaved } from "../../lib/notify";
import { errorMessage } from "../../store/api-errors";
import { usePostV1AdminMediaUploadMutation, type PostV1AdminMediaUploadApiArg } from "../../store/api.generated";
import {
  useDeleteAdminBlogPostMutation,
  useGetAdminBlogPostQuery,
  usePublishAdminBlogPostMutation,
  useUnpublishAdminBlogPostMutation,
  useUpdateAdminBlogPostMutation,
  type AdminBlogPost,
} from "./blog-api";

export function BlogEditorScreen({ id }: { id: string }) {
  const post = useGetAdminBlogPostQuery({ id }, { refetchOnMountOrArgChange: true });

  if (post.error) {
    return (
      <div className="space-y-4">
        <Link href="/admin/blog" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:underline">
          <ArrowLeftIcon className="size-4" /> Back to Blog
        </Link>
        <Alert variant="destructive">
          <AlertDescription>{errorMessage(post.error)}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!post.data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return <BlogEditorForm key={post.data.id} post={post.data} onRefresh={() => void post.refetch()} />;
}

function BlogEditorForm({ post, onRefresh }: { post: AdminBlogPost; onRefresh: () => void }) {
  const router = useRouter();
  const [version, setVersion] = useState(post.version);
  const [status, setStatus] = useState(post.status);
  const [title, setTitle] = useState(post.title);
  const [slug, setSlug] = useState(post.slug);
  const [excerpt, setExcerpt] = useState(post.excerpt);
  const [content, setContent] = useState<unknown>(post.content);
  const [coverMediaId, setCoverMediaId] = useState<string | null>(post.coverImageMediaId);
  const [coverUrl, setCoverUrl] = useState<string | null>(post.coverImage?.url ?? null);
  const [authorName, setAuthorName] = useState(post.authorName);
  const [category, setCategory] = useState(post.category);
  const [tagsText, setTagsText] = useState(post.tags.join(", "));
  const [seoTitle, setSeoTitle] = useState(post.seo?.title ?? "");
  const [seoDescription, setSeoDescription] = useState(post.seo?.description ?? "");
  const [deleteOpen, setDeleteOpen] = useState(false);

  const fileInput = useRef<HTMLInputElement>(null);
  const [uploadMedia, uploadState] = usePostV1AdminMediaUploadMutation();
  const [updatePost, saveState] = useUpdateAdminBlogPostMutation();
  const [publishPost, publishState] = usePublishAdminBlogPostMutation();
  const [unpublishPost, unpublishState] = useUnpublishAdminBlogPostMutation();
  const [deletePost, deleteState] = useDeleteAdminBlogPostMutation();

  const busy = saveState.isLoading || publishState.isLoading || unpublishState.isLoading || deleteState.isLoading;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        void handleSave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function parsedTags() {
    return tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  }

  async function handleSave(): Promise<boolean> {
    if (!title.trim()) return false;
    try {
      const updated = await updatePost({
        id: post.id,
        body: {
          title: title.trim(),
          slug: slug.trim(),
          excerpt: excerpt.trim(),
          content,
          coverImageMediaId: coverMediaId,
          authorName: authorName.trim(),
          category: category.trim(),
          tags: parsedTags(),
          seo: {
            ...(seoTitle.trim() ? { title: seoTitle.trim() } : {}),
            ...(seoDescription.trim() ? { description: seoDescription.trim() } : {}),
          },
          version,
        },
      }).unwrap();
      setVersion(updated.version);
      setSlug(updated.slug);
      setStatus(updated.status);
      onRefresh();
      notifySaved("Blog post saved.");
      return true;
    } catch (err) {
      notifyError(err);
      return false;
    }
  }

  async function handlePublish() {
    const saved = await handleSave();
    if (!saved) return;
    try {
      const updated = await publishPost({ id: post.id }).unwrap();
      setVersion(updated.version);
      setStatus(updated.status);
      onRefresh();
      notifySaved("Blog post published.");
    } catch (err) {
      notifyError(err);
    }
  }

  async function handleUnpublish() {
    try {
      const updated = await unpublishPost({ id: post.id }).unwrap();
      setVersion(updated.version);
      setStatus(updated.status);
      onRefresh();
      notifySaved("Blog post moved back to draft.");
    } catch (err) {
      notifyError(err);
    }
  }

  async function handleDelete() {
    try {
      await deletePost({ id: post.id }).unwrap();
      notifySaved("Blog post deleted.");
      router.push("/admin/blog");
    } catch (err) {
      notifyError(err);
    }
  }

  async function handleCoverUpload(file: File) {
    try {
      const form = new FormData();
      form.append("file", file);
      const media = await uploadMedia({ body: form as unknown as PostV1AdminMediaUploadApiArg["body"] }).unwrap();
      setCoverMediaId(media.id);
      setCoverUrl(media.url);
      notifySaved(`${file.name} uploaded.`);
    } catch (err) {
      notifyError(err);
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link href="/admin/blog" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:underline">
          <ArrowLeftIcon className="size-4" /> Back to Blog
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <AiBlogButton
            input={{
              title,
              category: category.trim() || undefined,
              tags: parsedTags(),
              excerpt: excerpt.trim() || undefined,
              currentContent: content,
              coverImageMediaId: coverMediaId,
            }}
            onApply={(fields, s) => {
              if (fields.title) setTitle(s.title);
              if (fields.excerpt) setExcerpt(s.excerpt);
              if (fields.content) setContent(s.content);
              if (fields.tags) setTagsText(s.tags.join(", "));
              if (fields.seo) {
                setSeoTitle(s.seoTitle);
                setSeoDescription(s.seoDescription);
              }
            }}
          />
          <Badge variant={status === "ACTIVE" ? "default" : "secondary"}>
            {status === "ACTIVE" ? "Published" : "Draft"}
          </Badge>
          {status === "ACTIVE" && (
            <Button size="sm" variant="outline" nativeButton={false} render={<Link href={`/en-bd/blog/${slug}`} target="_blank" />}>
              <ExternalLinkIcon className="size-3.5" /> View live
            </Button>
          )}
          <Button size="sm" variant="outline" disabled={busy} onClick={() => void handleSave()}>
            {saveState.isLoading ? "Saving…" : "Save"}
          </Button>
          {status === "ACTIVE" ? (
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => void handleUnpublish()}>
              Unpublish
            </Button>
          ) : (
            <Button size="sm" disabled={busy} onClick={() => void handlePublish()}>
              <GlobeIcon className="size-3.5" /> Publish
            </Button>
          )}
          <Button size="sm" variant="ghost" className="text-destructive" disabled={busy} onClick={() => setDeleteOpen(true)}>
            <Trash2Icon className="size-4" />
          </Button>
        </div>
      </div>

      <PageHeader
        title={title || "Untitled post"}
        description={`${post.readingTimeMinutes} min read · Last updated ${formatDateTime(post.updatedAt)}`}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Main article editor (TipTap) */}
        <div className="space-y-5">
          <Field>
            <FieldLabel htmlFor="blog-title">Title</FieldLabel>
            <Input
              id="blog-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Article title"
              className="text-base font-medium"
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="blog-excerpt">Excerpt / Summary</FieldLabel>
            <Textarea
              id="blog-excerpt"
              rows={2}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Short summary shown on the blog listing page and social shares…"
            />
          </Field>

          <Field>
            <FieldLabel>Article Body (TipTap)</FieldLabel>
            <RichTextEditor
              value={content}
              onChange={(doc) => setContent(doc ?? { type: "doc", content: [{ type: "paragraph" }] })}
              placeholder="Write your blog post here… Use headings, lists, quotes, links, and formatting."
            />
          </Field>
        </div>

        {/* Sidebar metadata, cover image, tags, SEO */}
        <div className="space-y-5">
          <div className="rounded-lg border bg-card p-4 space-y-4">
            <h2 className="text-sm font-semibold">Cover Image</h2>
            {coverUrl ? (
              <div className="space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- storage URL */}
                <img src={coverUrl} alt={title} className="w-full aspect-video rounded-md border object-cover" />
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    disabled={uploadState.isLoading}
                    onClick={() => fileInput.current?.click()}
                  >
                    Replace
                  </Button>
                  <MediaLibraryDialog
                    selectedId={coverMediaId}
                    onPick={(m) => {
                      setCoverMediaId(m.id);
                      setCoverUrl(m.url);
                    }}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setCoverMediaId(null);
                      setCoverUrl(null);
                    }}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  disabled={uploadState.isLoading}
                  onClick={() => fileInput.current?.click()}
                >
                  <UploadIcon className="size-4" />
                  {uploadState.isLoading ? "Uploading…" : "Upload"}
                </Button>
                <MediaLibraryDialog
                  selectedId={coverMediaId}
                  onPick={(m) => {
                    setCoverMediaId(m.id);
                    setCoverUrl(m.url);
                  }}
                  trigger={
                    <Button type="button" variant="outline" className="flex-1">
                      <ImageIcon className="size-4" /> Choose
                    </Button>
                  }
                />
              </div>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleCoverUpload(file);
              }}
            />
          </div>

          <div className="rounded-lg border bg-card p-4 space-y-4">
            <h2 className="text-sm font-semibold">Post Details</h2>
            <Field>
              <FieldLabel htmlFor="blog-slug">URL Slug</FieldLabel>
              <Input
                id="blog-slug"
                className="font-mono text-xs"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
              />
              <FieldDescription>Published at `/blog/{slug || "..."}`</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="blog-author">Author</FieldLabel>
              <Input
                id="blog-author"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g. Editorial Team"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="blog-category">Category</FieldLabel>
              <Input
                id="blog-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Guides, Craftsmanship"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="blog-tags">Tags</FieldLabel>
              <Input
                id="blog-tags"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="leather, care, bags (comma separated)"
              />
            </Field>
          </div>

          <div className="rounded-lg border bg-card p-4 space-y-4">
            <h2 className="text-sm font-semibold">SEO</h2>
            <Field>
              <FieldLabel htmlFor="blog-seo-title">SEO Title</FieldLabel>
              <Input
                id="blog-seo-title"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder={title}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="blog-seo-desc">Meta Description</FieldLabel>
              <Textarea
                id="blog-seo-desc"
                rows={3}
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder={excerpt}
              />
            </Field>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete blog post?"
        description="This permanently removes the article and cannot be undone."
        confirmLabel="Delete post"
        destructive
        onConfirm={() => handleDelete()}
      />
    </div>
  );
}
