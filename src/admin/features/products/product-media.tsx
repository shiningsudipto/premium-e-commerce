"use client";

import { useRef, useState, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, ImageIcon, ImagePlusIcon, UploadIcon, XIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { errorCode } from "../../store/api-errors";
import {
  useGetV1AdminMediaQuery,
  usePostV1AdminMediaUploadMutation,
  usePutV1AdminProductsIdMediaMutation,
  type PostV1AdminMediaUploadApiArg,
} from "../../store/api.generated";
import { useCan } from "../../components/can";
import { useCursorPages } from "../../components/data-table/use-cursor-pages";
import { notifyError, notifySaved } from "../../lib/notify";
import { moveItem, type Product } from "./product-form";
import { Section } from "./section";

export type MediaItem = { mediaId: string; url: string; alt: string | null; mimeType: string; variantIds: string[] };
type Item = MediaItem;

const ACCEPT = "image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml,video/mp4,video/webm";
const ACCEPTED = new Set(ACCEPT.split(","));

function Thumb({ url, alt, mimeType }: { url: string; alt: string | null; mimeType: string }) {
  if (!mimeType.startsWith("image/")) {
    return (
      <span className="grid size-full place-items-center bg-muted text-xs text-muted-foreground">
        {mimeType.split("/")[1]}
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element -- media URLs come from any storage host
  return <img src={url} alt={alt ?? ""} className="size-full object-cover" />;
}

// Product media (spec §3.9): ordered, the first one is the main image. Files upload straight to
// the API, which stores them (Cloudinary or S3) and adds them to the library; without storage
// configured, media already in the library can still be added and reordered.
//
// MediaList is the editable list (upload several files or drop them, pick from the library,
// reorder, remove) and reports changes. MediaCard saves it for an existing product; the
// new-product form keeps the list and attaches it when the product is created.
export function MediaList({
  items,
  onChange,
  uploadedHint,
  description = "The first item is the main image on listings and the product page.",
  footer,
}: {
  items: Item[];
  onChange: (items: Item[]) => void;
  /** shown after an upload: what still has to happen for it to be attached */
  uploadedHint: string;
  description?: string;
  footer?: ReactNode;
}) {
  const canWrite = useCan("products.write");
  const canUpload = useCan("media.write");
  const [storageMissing, setStorageMissing] = useState(false);
  const [left, setLeft] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploadMedia] = usePostV1AdminMediaUploadMutation();
  const canAddFiles = canWrite && canUpload && !storageMissing;

  async function upload(files: File[]) {
    const accepted = files.filter((f) => ACCEPTED.has(f.type));
    if (!accepted.length) return;
    setLeft(accepted.length);
    // uploads finish one by one; each adds to the list as it was after the previous one
    let list = items;
    let done = 0;
    for (const file of accepted) {
      try {
        const form = new FormData();
        form.append("file", file);
        // a multipart request: the generated type lists its fields, but the body sent is FormData
        const media = await uploadMedia({ body: form as unknown as PostV1AdminMediaUploadApiArg["body"] }).unwrap();
        if (!list.some((i) => i.mediaId === media.id)) {
          list = [
            ...list,
            { mediaId: media.id, url: media.url, alt: media.alt, mimeType: media.mimeType, variantIds: [] },
          ];
          onChange(list);
        }
        done++;
      } catch (error) {
        if (errorCode(error) === "STORAGE_NOT_CONFIGURED") {
          setStorageMissing(true);
          break;
        }
        notifyError(
          error instanceof Error ? { data: { code: "UPLOAD", message: `${file.name}: ${error.message}` } } : error,
        );
      } finally {
        setLeft((n) => Math.max(0, n - 1));
      }
    }
    setLeft(0);
    if (done) notifySaved(`${done === 1 ? accepted[0]!.name : `${done} files`} uploaded. ${uploadedHint}`);
    if (fileInput.current) fileInput.current.value = "";
  }

  return (
    <Section
      title="Media"
      description={description}
      actions={
        canWrite && (
          <>
            <LibraryPicker
              selected={items.map((i) => i.mediaId)}
              onPick={(item) => {
                if (!items.some((i) => i.mediaId === item.mediaId)) onChange([...items, item]);
              }}
            />
            {canAddFiles && (
              <>
                <input
                  ref={fileInput}
                  type="file"
                  accept={ACCEPT}
                  multiple
                  className="sr-only"
                  aria-label="Upload files"
                  onChange={(e) => void upload([...(e.target.files ?? [])])}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={left > 0}
                  onClick={() => fileInput.current?.click()}
                >
                  <UploadIcon /> {left ? `Uploading${left > 1 ? ` (${left} left)` : ""}…` : "Upload"}
                </Button>
              </>
            )}
          </>
        )
      }
    >
      {storageMissing && (
        <Alert className="mb-4">
          <AlertTitle>File uploads aren&apos;t available</AlertTitle>
          <AlertDescription>
            Storage isn&apos;t configured for this environment. You can still pick and reorder media already in the
            library.
          </AlertDescription>
        </Alert>
      )}
      {items.length === 0 ? (
        canAddFiles ? (
          <button
            type="button"
            disabled={left > 0}
            onClick={() => fileInput.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void upload([...e.dataTransfer.files]);
            }}
            className="flex w-full flex-col items-center gap-1 rounded-md border border-dashed px-4 py-8 text-sm text-muted-foreground transition-colors hover:bg-muted/40"
          >
            <ImagePlusIcon className="size-5" aria-hidden />
            <span>{left ? "Uploading…" : "Drop images here or click to upload"}</span>
            <span className="text-xs">PNG, JPG, WebP, AVIF, GIF, SVG, or MP4/WebM video. Several at once is fine.</span>
          </button>
        ) : (
          <p className="text-sm text-muted-foreground">No media yet.</p>
        )
      ) : (
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {items.map((item, i) => (
            <li key={item.mediaId} className="space-y-1.5">
              <div className="relative aspect-square overflow-hidden rounded-md border">
                <Thumb {...item} />
                {i === 0 && (
                  <span className="absolute top-1 left-1 rounded bg-background/90 px-1.5 py-0.5 text-[10px] font-medium">
                    Main
                  </span>
                )}
              </div>
              {canWrite && (
                <div className="flex justify-center gap-1">
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    aria-label="Move earlier"
                    disabled={i === 0}
                    onClick={() => onChange(moveItem(items, i, i - 1))}
                  >
                    <ArrowUpIcon />
                  </Button>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    aria-label="Move later"
                    disabled={i === items.length - 1}
                    onClick={() => onChange(moveItem(items, i, i + 1))}
                  >
                    <ArrowDownIcon />
                  </Button>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    aria-label="Remove from product"
                    onClick={() => onChange(items.filter((x) => x.mediaId !== item.mediaId))}
                  >
                    <XIcon />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      {footer}
    </Section>
  );
}

export function MediaCard({ product }: { product: Product }) {
  const canWrite = useCan("products.write");
  const saved: Item[] = product.media.map((m) => ({
    mediaId: m.media.id,
    url: m.media.url,
    alt: m.media.alt,
    mimeType: m.media.mimeType,
    variantIds: m.variantIds,
  }));
  const savedKey = JSON.stringify(saved.map((i) => i.mediaId));
  const [draft, setDraft] = useState<{ key: string; items: Item[] }>({ key: savedKey, items: saved });
  // a refetch (after saving here or elsewhere) replaces an untouched draft
  const items = draft.key === savedKey ? draft.items : saved;
  const setItems = (next: Item[]) => setDraft({ key: savedKey, items: next });
  const dirty = JSON.stringify(items.map((i) => i.mediaId)) !== savedKey;
  const [saveMedia, save] = usePutV1AdminProductsIdMediaMutation();

  return (
    <MediaList
      items={items}
      onChange={setItems}
      uploadedHint="Save media to attach it."
      footer={
        canWrite &&
        dirty && (
          <div className="mt-4 flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setItems(saved)}>
              Discard
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={save.isLoading}
              onClick={() =>
                saveMedia({
                  id: product.id,
                  body: { items: items.map((i) => ({ mediaId: i.mediaId, variantIds: i.variantIds })) },
                })
                  .unwrap()
                  .then(() => notifySaved("Media saved"), notifyError)
              }
            >
              {save.isLoading ? "Saving…" : "Save media"}
            </Button>
          </div>
        )
      }
    />
  );
}

function LibraryPicker({ onPick, selected }: { onPick: (item: Item) => void; selected: string[] }) {
  const [open, setOpen] = useState(false);
  const pages = useCursorPages();
  const media = useGetV1AdminMediaQuery(
    { limit: 24, ...(pages.cursor ? { cursor: pages.cursor } : {}) },
    { skip: !open },
  );
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button type="button" size="sm" variant="outline">
            <ImagePlusIcon /> Add from library
          </Button>
        }
      />
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Media library</DialogTitle>
          <DialogDescription>Pick items to add to this product.</DialogDescription>
        </DialogHeader>
        {media.isLoading && <Skeleton className="h-40 w-full" />}
        {media.data?.items.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            <ImageIcon className="mx-auto mb-2 size-5" aria-hidden />
            The library is empty.
          </p>
        )}
        <div className="grid max-h-[60vh] grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4">
          {media.data?.items.map((m) => {
            const picked = selected.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                disabled={picked}
                aria-label={picked ? `${m.alt ?? m.key} (added)` : `Add ${m.alt ?? m.key}`}
                onClick={() => onPick({ mediaId: m.id, url: m.url, alt: m.alt, mimeType: m.mimeType, variantIds: [] })}
                className="aspect-square overflow-hidden rounded-md border outline-none hover:ring-2 hover:ring-ring focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                <Thumb url={m.url} alt={m.alt} mimeType={m.mimeType} />
              </button>
            );
          })}
        </div>
        {(pages.hasPrevious || media.data?.nextCursor) && (
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="outline" disabled={!pages.hasPrevious} onClick={pages.previous}>
              Previous
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!media.data?.nextCursor}
              onClick={() => pages.next(media.data?.nextCursor)}
            >
              Next
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
