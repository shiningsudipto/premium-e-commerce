"use client";

import { useState, type ReactElement } from "react";
import { ImageIcon } from "lucide-react";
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
import { useCan } from "./can";
import { useCursorPages } from "./data-table/use-cursor-pages";
import { useGetV1AdminMediaQuery } from "../store/api.generated";

export type PickedMedia = { id: string; url: string; alt: string | null };

export function MediaLibraryDialog({
  selectedId,
  onPick,
  trigger,
}: {
  selectedId?: string | null;
  onPick: (media: PickedMedia) => void;
  trigger?: ReactElement;
}) {
  const canBrowse = useCan("products.read");
  const [open, setOpen] = useState(false);

  if (!canBrowse) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          trigger ?? (
            <Button type="button" variant="outline" size="sm">
              <ImageIcon className="size-3.5" /> Choose
            </Button>
          )
        }
      />
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Choose from media library</DialogTitle>
          <DialogDescription>Select an already-uploaded image from your store library.</DialogDescription>
        </DialogHeader>
        {open && (
          <MediaGrid
            selected={selectedId ?? ""}
            onPick={(m) => {
              onPick(m);
              setOpen(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function MediaGrid({ selected, onPick }: { selected: string; onPick: (m: PickedMedia) => void }) {
  const pages = useCursorPages();
  const media = useGetV1AdminMediaQuery({ limit: 24, ...(pages.cursor ? { cursor: pages.cursor } : {}) });
  const images = media.data?.items.filter((m) => m.mimeType.startsWith("image/"));

  return (
    <>
      {media.isLoading && <Skeleton className="h-40 w-full" />}
      {images?.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No uploaded images yet.</p>}
      <div className="grid max-h-[60vh] grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4">
        {images?.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-label={`${m.alt ?? m.key}${m.id === selected ? " (selected)" : ""}`}
            aria-pressed={m.id === selected}
            onClick={() => onPick({ id: m.id, url: m.url, alt: m.alt })}
            className="aspect-square overflow-hidden rounded-md border outline-none hover:ring-2 hover:ring-ring focus-visible:ring-2 focus-visible:ring-ring aria-pressed:ring-2 aria-pressed:ring-primary"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- media URLs come from storage */}
            <img src={m.url} alt="" className="size-full object-cover" />
          </button>
        ))}
      </div>
      {(pages.hasPrevious || media.data?.nextCursor) && (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" disabled={!pages.hasPrevious} onClick={pages.previous}>
            Previous
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!media.data?.nextCursor}
            onClick={() => pages.next(media.data?.nextCursor)}
          >
            Next
          </Button>
        </div>
      )}
    </>
  );
}
