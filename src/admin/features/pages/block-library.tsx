"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { BlockPreviewButton, hasPreview } from "./block-previews";
import type { BlockDef } from "./block-tree";

const GROUPS: { key: BlockDef["group"]; label: string }[] = [
  { key: "content", label: "Content" },
  { key: "layout", label: "Layout" },
  { key: "commerce", label: "Commerce" },
  { key: "marketing", label: "Marketing" },
  { key: "advanced", label: "Advanced" },
];

// The block library: every block the staff member may add, grouped. Blocks that need a
// permission they lack (custom HTML) aren't offered.
export function BlockLibraryDialog({
  open,
  onOpenChange,
  defs,
  intoContainer,
  onPick,
  shortcuts = [],
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defs: BlockDef[];
  intoContainer: boolean;
  onPick: (def: BlockDef) => void;
  // ready-made layouts (several blocks at once), offered at the top level only
  shortcuts?: { key: string; label: string; hint: string; onPick: () => void }[];
}) {
  // container blocks aren't nested in each other
  const available = defs.filter((d) => !(intoContainer && d.container));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add a block</DialogTitle>
          <DialogDescription>
            {intoContainer
              ? "The block becomes a new column of the container."
              : "The block is added at the end of the page. Drag it or use the arrows to move it."}
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[65vh] space-y-5 overflow-y-auto">
          {!intoContainer && shortcuts.length > 0 && (
            <section aria-labelledby="block-group-shortcuts">
              <h3 id="block-group-shortcuts" className="mb-2 text-xs font-medium text-muted-foreground uppercase">
                Ready-made layouts
              </h3>
              <ul className="grid gap-2 sm:grid-cols-3">
                {shortcuts.map((s) => (
                  <li key={s.key}>
                    <button
                      type="button"
                      className="w-full rounded-md border border-dashed p-3 text-left text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={s.onPick}
                    >
                      <span className="block font-medium">{s.label}</span>
                      <span className="block text-[11px] text-muted-foreground">{s.hint}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {GROUPS.map((g) => {
            const items = available.filter((d) => d.group === g.key);
            if (!items.length) return null;
            return (
              <section key={g.key} aria-labelledby={`block-group-${g.key}`}>
                <h3 id={`block-group-${g.key}`} className="mb-2 text-xs font-medium text-muted-foreground uppercase">
                  {g.label}
                </h3>
                <ul className="grid gap-2 sm:grid-cols-3">
                  {items.map((d) => (
                    <li key={d.type} className="relative">
                      <button
                        type="button"
                        className={cn(
                          "w-full rounded-md border p-3 text-left text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                          hasPreview(d.type) && "pr-9",
                        )}
                        onClick={() => onPick(d)}
                      >
                        <span className="block font-medium">{d.label}</span>
                        <span className="block font-mono text-[11px] text-muted-foreground">
                          {d.type}
                          {d.container ? " · each block inside is a column" : ""}
                        </span>
                      </button>
                      {/* beside the card, not inside it: a button can't hold another button */}
                      <BlockPreviewButton type={d.type} label={d.label} className="absolute top-2 right-2" />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
