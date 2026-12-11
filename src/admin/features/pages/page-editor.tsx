"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArchiveIcon,
  ArrowLeftIcon,
  BookOpenIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  Code2Icon,
  Columns3Icon,
  CopyIcon,
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  FileTextIcon,
  GalleryHorizontalIcon,
  GlobeIcon,
  GripVerticalIcon,
  HandshakeIcon,
  HelpCircleIcon,
  HistoryIcon,
  ImageIcon,
  LayersIcon,
  LayoutGridIcon,
  ListCollapseIcon,
  Loader2Icon,
  MailIcon,
  MinusIcon,
  MonitorIcon,
  PlusIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  SearchIcon,
  SettingsIcon,
  ShoppingBagIcon,
  SlidersHorizontalIcon,
  SmartphoneIcon,
  SparklesIcon,
  SplitIcon,
  TabletIcon,
  Trash2Icon,
  TypeIcon,
  UsersRoundIcon,
  VideoIcon,
  BlocksIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useCan, useMe } from "../../components/can";
import { ConfirmDialog } from "../../components/confirm-dialog";
import { formatDateTime } from "../../lib/format";
import { notifyError, notifySaved } from "../../lib/notify";
import { can } from "../../lib/permissions";
import { errorCode, errorMessage } from "../../store/api-errors";
import { API_URL } from "../../store/base-api";
import {
  useGetV1AdminBlocksQuery,
  useGetV1AdminMarketsQuery,
  useGetV1AdminPagesIdQuery,
  usePostV1AdminPagesIdPreviewLinkMutation,
  usePostV1AdminPagesIdPublishMutation,
  usePostV1AdminPagesIdUnpublishMutation,
  usePutV1AdminPagesIdMutation,
} from "../../store/api.generated";
import { cleanSeo, readSeo, type Seo } from "../products/product-form";
import { BlockInspector } from "./block-inspector";
import { BlockLibraryDialog } from "./block-library";
import { BlockPreviewButton, hasPreview } from "./block-previews";
import {
  blockSummary,
  defaultProps,
  duplicateBlock,
  findBlock,
  hasRoom,
  insertBlock,
  marketSegments,
  moveBlock,
  moveBy,
  newBlockId,
  PAGE_STATE_LABEL,
  pageErrors,
  pageState,
  previewPath,
  readBlocks,
  removeBlock,
  toApiBlocks,
  updateBlock,
  validateTree,
  type Block,
  type BlockDef,
  type PageErrors,
} from "./block-tree";
import { DeletePageDialog } from "./page-delete";
import { PreviewDialog, PublishDialog, ScheduleDialog, VersionsCard, type AdminPage } from "./page-publishing";
import { KIND_LABEL, STATE_BADGE } from "./pages-screen";

const HANDLE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NO_ERRORS: PageErrors = { fields: {}, blocks: {}, general: [] };

const DEVICES = [
  { id: "desktop", label: "Desktop", width: "100%", icon: MonitorIcon, hint: "Desktop (100%)" },
  { id: "tablet", label: "Tablet", width: "820px", icon: TabletIcon, hint: "Tablet (820px)" },
  { id: "phone", label: "Phone", width: "390px", icon: SmartphoneIcon, hint: "Phone (390px)" },
] as const;
type Device = (typeof DEVICES)[number]["id"];

const LANGUAGE: Record<string, string> = { en: "English", bn: "বাংলা" };
const segmentLabel = (segment: string) => {
  const [locale, market] = segment.split("-");
  return `${LANGUAGE[locale!] ?? locale} · ${market?.toUpperCase()}`;
};

// Metadata, icons and categorisation for the Elementor block catalog
const BLOCK_CATALOG_META: Record<
  string,
  { icon: typeof SparklesIcon; category: string; description: string; badge?: string }
> = {
  hero: {
    icon: SparklesIcon,
    category: "Hero & Banners",
    description: "Full-width hero section with heading, kicker, and action CTA button",
  },
  video_hero: {
    icon: VideoIcon,
    category: "Hero & Banners",
    description: "Autoplaying background video hero with top nav overlay & bottom CTAs",
    badge: "New",
  },
  before_after: {
    icon: SplitIcon,
    category: "Media & Showcase",
    description: "Interactive before/after comparison slider with 2px divider & drag grip",
    badge: "New",
  },
  customer_logos: {
    icon: HandshakeIcon,
    category: "Media & Showcase",
    description: "Single centered row of 6 partner marks with social-proof kicker",
    badge: "New",
  },
  image: {
    icon: ImageIcon,
    category: "Media & Showcase",
    description: "Full-bleed, framed, or portrait image with aspect ratio & captions",
  },
  carousel: {
    icon: GalleryHorizontalIcon,
    category: "Media & Showcase",
    description: "Swipeable cards or smooth horizontal scroll reel for slides & products",
  },
  products: {
    icon: ShoppingBagIcon,
    category: "Commerce",
    description: "Grid of featured products, best sellers, or hand-picked collections",
  },
  blog_grid: {
    icon: BookOpenIcon,
    category: "Content & Structure",
    description: "Grid of latest, category-filtered, or all blog posts (1–4 per row)",
  },
  collection: {
    icon: LayersIcon,
    category: "Commerce",
    description: "Showcase an entire product collection with cover & items",
  },
  content_stack: {
    icon: FileTextIcon,
    category: "Content & Structure",
    description: "Structured section with eyebrow, headings, paragraphs, and buttons",
  },
  columns: {
    icon: Columns3Icon,
    category: "Content & Structure",
    description: "Flexible multi-column container for side-by-side content blocks",
  },
  section: {
    icon: LayoutGridIcon,
    category: "Content & Structure",
    description: "Full-width section wrapper with background, padding, and width controls",
  },
  column: {
    icon: Columns3Icon,
    category: "Content & Structure",
    description: "Vertical column container to stack images, text, and buttons inside Columns",
  },
  button: {
    icon: ExternalLinkIcon,
    category: "Content & Structure",
    description: "Standalone button or link with alignment and style options",
  },
  divider: {
    icon: MinusIcon,
    category: "Content & Structure",
    description: "Horizontal divider line with thickness, width, style, and color",
  },
  rich_text: {
    icon: TypeIcon,
    category: "Content & Structure",
    description: "Formatted text content with full markdown styling support",
  },
  newsletter: {
    icon: MailIcon,
    category: "Content & Structure",
    description: "Email capture newsletter signup form with discount incentive",
  },
  accordion: {
    icon: ListCollapseIcon,
    category: "Content & Structure",
    description: "Collapsible accordion drawers for FAQs, specs, and details",
  },
  legal_document: {
    icon: FileTextIcon,
    category: "Content & Structure",
    description: "Editorial legal page layout with sticky Table of Contents, sections & data tables",
  },
  table_of_contents: {
    icon: ListCollapseIcon,
    category: "Content & Structure",
    description: "Numbered sidebar navigation card linking to section anchors on the page",
  },
  data_table: {
    icon: LayoutGridIcon,
    category: "Content & Structure",
    description: "Clean editorial data table (retention schedules, plan comparisons, size charts)",
  },
  html: {
    icon: Code2Icon,
    category: "Advanced",
    description: "Raw custom HTML markup, embed codes, and third-party widgets",
  },
  global_section: {
    icon: GlobeIcon,
    category: "Advanced",
    description: "Reusable shared global section referenced across multiple pages",
  },
};

export function PageEditorScreen({ id }: { id: string }) {
  const page = useGetV1AdminPagesIdQuery({ id });
  const catalog = useGetV1AdminBlocksQuery({});
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const error = page.error ?? catalog.error;
  if (error) {
    return (
      <div className="p-6 max-w-xl mx-auto space-y-4">
        <Link
          href="/admin/pages"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:underline"
        >
          <ArrowLeftIcon className="size-4" aria-hidden /> Back to Pages
        </Link>
        <Alert variant="destructive">
          <AlertDescription>{errorMessage(error)}</AlertDescription>
        </Alert>
      </div>
    );
  }
  if (!page.data || !catalog.data) {
    return (
      <div className="fixed inset-0 flex flex-col bg-background">
        <div className="h-13 border-b flex items-center px-4 justify-between bg-card">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-8 w-32" />
        </div>
        <div className="flex-1 flex">
          <div className="w-96 border-r p-4 space-y-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
          <div className="flex-1 p-6 flex justify-center items-center">
            <Skeleton className="h-5/6 w-4/5 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    // Keyed by page.data.id only (not version) so saving drafts does not tear down and reconstruct the editor!
    <PageEditor
      key={page.data.id}
      page={page.data}
      defs={catalog.data}
      selectedId={selectedId}
      setSelectedId={setSelectedId}
      reload={() => void page.refetch()}
    />
  );
}

function PageEditor({
  page,
  defs,
  selectedId,
  setSelectedId,
  reload,
}: {
  page: AdminPage;
  defs: BlockDef[];
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  reload: () => void;
}) {
  const me = useMe();
  const canWrite = useCan("content.pages.write");
  const canMarkets = useCan("settings.read");
  const markets = useGetV1AdminMarketsQuery({}, { skip: !canMarkets });
  const segments = marketSegments(markets.data ?? []);

  const permissions = me.data?.permissions;
  const defsByType = useMemo(() => new Map(defs.map((d) => [d.type, d])), [defs]);
  const allowedDefs = useMemo(
    () => defs.filter((d) => !d.permission || can(permissions, d.permission)),
    [defs, permissions],
  );

  // Editor mode & navigation
  type PanelTab = "elements" | "layers" | "edit" | "settings";
  const [activeTab, setActiveTab] = useState<PanelTab>(() => (readBlocks(page.blocks).length === 0 ? "elements" : "layers"));
  const [device, setDevice] = useState<Device>("desktop");
  const [chosenSegment, setChosenSegment] = useState<string | null>(null);
  const activeSegment = chosenSegment ?? segments[0] ?? null;

  // Live preview connection
  const [createLink, linkMutation] = usePostV1AdminPagesIdPreviewLinkMutation();
  const [previewToken, setPreviewToken] = useState<{ handle: string; token: string } | null>(null);
  const [previewKey, setPreviewKey] = useState(() => Date.now());
  const [frameLoading, setFrameLoading] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const syncSelectionToPreview = useCallback((blockId: string | null) => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { type: "cms:select-block", blockId },
        window.location.origin,
      );
    } catch {
      // ignore cross-origin or detached iframe errors
    }
  }, []);

  useEffect(() => {
    syncSelectionToPreview(selectedId);
  }, [selectedId, syncSelectionToPreview]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string } | null;
      if (data?.type === "cms:preview-ready") {
        syncSelectionToPreview(selectedId);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [selectedId, syncSelectionToPreview]);

  // Search & block library
  const [blockSearch, setBlockSearch] = useState("");
  const [libraryParentId, setLibraryParentId] = useState<string | null>(null);
  const [libraryDialogOpen, setLibraryDialogOpen] = useState(false);

  // Drag & drop and collapse state in Layers
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragTarget, setDragTarget] = useState<{ id: string; pos: "before" | "after" } | null>(null);
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const wasDraggingRef = useRef(false);

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const collectContainerIds = (list: Block[]): string[] => {
    const ids: string[] = [];
    for (const b of list) {
      const def = defsByType.get(b.type);
      if (b.id && (def?.container || (b.children && b.children.length > 0))) {
        ids.push(b.id);
      }
      if (b.children?.length) ids.push(...collectContainerIds(b.children));
    }
    return ids;
  };

  // Data state
  const [initialBlocks] = useState(() => readBlocks(page.blocks));
  const [title, setTitle] = useState(page.title);
  const [handle, setHandle] = useState(page.handle);
  const [seo, setSeo] = useState<Seo>(() => readSeo(page.seo));
  const [blocks, setBlocks] = useState<Block[]>(initialBlocks);
  const [apiErrors, setApiErrors] = useState<PageErrors>(NO_ERRORS);
  const [showErrors, setShowErrors] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [isAutoSaving, setIsAutoSaving] = useState(false);

  // Keep track of the current database version so consecutive saves never hit VERSION_CONFLICT
  const currentVersionRef = useRef(page.version);
  useEffect(() => {
    currentVersionRef.current = page.version;
  }, [page.version]);

  const [savePage, save] = usePutV1AdminPagesIdMutation();
  const [publishPage, publishing] = usePostV1AdminPagesIdPublishMutation();
  const [unpublishPage, unpublishing] = usePostV1AdminPagesIdUnpublishMutation();
  const busy = save.isLoading || publishing.isLoading || unpublishing.isLoading || linkMutation.isLoading || isAutoSaving;

  // Locked types
  const lockedTypes = [...new Set(collectTypes(blocks))].filter((t) => {
    const p = defsByType.get(t)?.permission;
    return p && !can(permissions, p);
  });
  const readOnly = !canWrite || lockedTypes.length > 0 || conflict;

  const snapshot = (t: string, h: string, s: Seo, b: Block[]) =>
    JSON.stringify({ t: t.trim(), h, s: cleanSeo(s), b: toApiBlocks(b, defs) });
  const [initial, setInitial] = useState(() => snapshot(page.title, page.handle, readSeo(page.seo), initialBlocks));
  const dirty = snapshot(title, handle, seo, blocks) !== initial;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Request preview link on mount
  const fetchPreviewToken = useCallback(async () => {
    if (page.kind !== "PAGE") return null;
    try {
      const res = await createLink({ id: page.id, body: { hours: 1 } }).unwrap();
      setPreviewToken({ handle: res.handle, token: res.token });
      return res;
    } catch {
      return null;
    }
  }, [page.id, page.kind, createLink]);

  useEffect(() => {
    void fetchPreviewToken();
  }, [fetchPreviewToken]);

  // Cache-busting preview URL ensures browser never caches 307 redirect or old draft
  const previewUrl = useMemo(() => {
    if (!previewToken) return null;
    const base = previewPath(previewToken, activeSegment);
    return `${base}&_t=${previewKey}`;
  }, [previewToken, activeSegment, previewKey]);

  const clientErrors = validateTree(blocks, defs);
  const localFields: Record<string, string> = {
    ...(title.trim() ? {} : { title: "Enter a title" }),
    ...(HANDLE.test(handle) ? {} : { handle: "Lowercase letters, numbers and dashes" }),
  };
  const invalid = Object.keys(clientErrors).length > 0 || Object.keys(localFields).length > 0;
  const blockErrors = (id: string): Record<string, string> => ({
    ...(apiErrors.blocks[id] ?? {}),
    ...(showErrors ? (clientErrors[id] ?? {}) : {}),
  });
  const errorIds = new Set([...Object.keys(apiErrors.blocks), ...(showErrors ? Object.keys(clientErrors) : [])]);
  const fieldError = (key: string) => (showErrors ? localFields[key] : undefined) ?? apiErrors.fields[key];

  // Queued saving mutex to prevent race conditions during rapid editing or dragging
  const isSavingRef = useRef(false);
  const pendingSaveRef = useRef<{ blocks: Block[]; quiet: boolean } | null>(null);

  const saveDraftQuietly = useCallback(
    async (sentBlocks: Block[], quiet = true): Promise<boolean> => {
      if (isSavingRef.current) {
        pendingSaveRef.current = { blocks: sentBlocks, quiet };
        return false;
      }
      isSavingRef.current = true;
      setIsAutoSaving(true);
      try {
        const res = await savePage({
          id: page.id,
          body: {
            handle,
            title: title.trim(),
            kind: page.kind,
            blocks: toApiBlocks(sentBlocks, defs),
            seo: cleanSeo(seo),
            version: currentVersionRef.current,
          },
        }).unwrap();

        currentVersionRef.current = res.version;
        setInitial(snapshot(title, handle, seo, sentBlocks));
        setApiErrors(NO_ERRORS);
        if (previewToken?.token) {
          void fetch(`/api/preview-draft?token=${encodeURIComponent(previewToken.token)}`, { method: "DELETE" });
        }
        // Refresh live preview with a fresh timestamp
        setPreviewKey(Date.now());
        setFrameLoading(true);
        if (!quiet) notifySaved("Draft saved. Live preview refreshed.");
        return true;
      } catch (error) {
        if (errorCode(error) === "VERSION_CONFLICT") {
          setConflict(true);
          toast.error("Someone else changed this page. Reload to get their version.");
          return false;
        }
        if (errorCode(error) === "ALREADY_EXISTS")
          setApiErrors({ ...NO_ERRORS, fields: { handle: "This handle is already used" } });
        else setApiErrors(pageErrors(error, sentBlocks));
        notifyError(error);
        return false;
      } finally {
        isSavingRef.current = false;
        setIsAutoSaving(false);
        if (pendingSaveRef.current) {
          const next = pendingSaveRef.current;
          pendingSaveRef.current = null;
          void saveDraftQuietly(next.blocks, next.quiet);
        }
      }
    },
    [defs, handle, page.id, page.kind, savePage, seo, title],
  );

  // Debounce ref for instant live preview without saving to DB
  const debouncedSaveRef = useRef<NodeJS.Timeout | null>(null);
  const mediaCacheRef = useRef<Record<string, { url: string; alt: string | null; width: number | null; height: number | null }>>({});

  const syncLivePreview = useCallback(
    async (nextBlocks: Block[], nextTitle: string = title) => {
      if (!previewToken?.token) return;
      try {
        // Collect any mediaIds referenced in unsaved blocks so newly uploaded/picked images render immediately
        const neededIds = new Set<string>();
        const walkMedia = (list: Block[]) => {
          for (const b of list) {
            const p = (b.props ?? {}) as Record<string, unknown>;
            for (const k of ["mediaId", "imageMediaId", "posterMediaId", "beforeImageMediaId", "afterImageMediaId"]) {
              if (typeof p[k] === "string" && p[k]) neededIds.add(p[k] as string);
            }
            if (b.children?.length) walkMedia(b.children);
          }
        };
        walkMedia(nextBlocks);
        const missing = [...neededIds].some((id) => !mediaCacheRef.current[id]);
        if (missing) {
          const res = await fetch(`${API_URL}/v1/admin/media?limit=50`, { credentials: "include" });
          if (res.ok) {
            const data = (await res.json()) as {
              items?: { id: string; url: string; alt: string | null; width: number | null; height: number | null }[];
            };
            for (const m of data.items ?? []) {
              mediaCacheRef.current[m.id] = { url: m.url, alt: m.alt, width: m.width, height: m.height };
            }
          }
        }

        await fetch("/api/preview-draft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: previewToken.token,
            title: nextTitle,
            blocks: toApiBlocks(nextBlocks, defs),
            media: mediaCacheRef.current,
          }),
        });
        iframeRef.current?.contentWindow?.postMessage(
          { type: "cms:refresh-preview" },
          window.location.origin,
        );
      } catch {
        // ignore transient preview sync errors
      }
    },
    [defs, previewToken?.token, title],
  );

  async function saveDraft(extra: { publishAt?: string | null } = {}, quiet = false): Promise<boolean> {
    setShowErrors(true);
    if (invalid) {
      toast.error("Fix the highlighted fields first.");
      return false;
    }
    if (debouncedSaveRef.current) clearTimeout(debouncedSaveRef.current);
    return saveDraftQuietly(blocks, quiet);
  }

  // Ctrl+S / Cmd+S save hotkey
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        if (!readOnly && dirty) {
          void saveDraft();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [readOnly, dirty, blocks, title, handle, seo]);

  async function publish(note: string | undefined): Promise<boolean> {
    if (dirty && !(await saveDraft({}, true))) return false;
    try {
      await publishPage({ id: page.id, body: note ? { note } : {} }).unwrap();
      notifySaved(page.kind === "PAGE" ? `${title.trim()} is live` : `${title.trim()} published`);
      setPreviewKey(Date.now());
      return true;
    } catch (error) {
      notifyError(error);
      return false;
    }
  }

  async function schedule(publishAt: string | null): Promise<boolean> {
    const ok = await saveDraft({ publishAt }, true);
    if (ok)
      notifySaved(
        publishAt ? `Scheduled to publish ${formatDateTime(publishAt)}` : "Schedule cancelled. The draft is saved.",
      );
    return ok;
  }

  const unpublish = (status: "DRAFT" | "ARCHIVED", message: string) =>
    unpublishPage({ id: page.id, body: { status } })
      .unwrap()
      .then(() => notifySaved(message), notifyError);

  const labelOf = (b: Block | undefined) => (b ? (defsByType.get(b.type)?.label ?? b.type) : "Block");
  const clearBlockErrors = (id: string) =>
    setApiErrors((e) => {
      if (!e.blocks[id]) return e;
      const rest = { ...e.blocks };
      delete rest[id];
      return { ...e, blocks: rest };
    });

  const selectBlock = (id: string | null, openEdit = false) => {
    setSelectedId(id);
    if (id && openEdit) {
      setActiveTab("edit");
    }
  };

  const actions = {
    select: selectBlock,
    moveBy: (id: string, delta: -1 | 1) => {
      const next = moveBy(blocks, id, delta);
      setBlocks(next);
      const loc = findBlock(next, id);
      if (loc) setAnnouncement(`${labelOf(loc.block)} moved to position ${loc.index + 1} of ${loc.siblings}`);
      void syncLivePreview(next);
    },
    moveTo: (id: string, parentId: string | null, index: number) => {
      const moving = findBlock(blocks, id);
      if (!moving) return;
      if (parentId !== null && defsByType.get(moving.block.type)?.container) {
        toast.error("Containers can't be placed inside other containers.");
        return;
      }
      if (parentId !== moving.parentId && !hasRoom(blocks, parentId)) {
        toast.error(parentId ? "That container is full." : "The page has the maximum number of blocks.");
        return;
      }
      const next = moveBlock(blocks, id, parentId, index);
      setBlocks(next);
      const loc = findBlock(next, id);
      if (loc && next !== blocks) {
        setAnnouncement(
          `${labelOf(loc.block)} moved to position ${loc.index + 1} of ${loc.siblings}${
            loc.parentId ? ` in ${labelOf(findBlock(next, loc.parentId)?.block)}` : ""
          }`,
        );
      }
      void syncLivePreview(next);
    },
    duplicate: (id: string) => {
      const { tree, id: copy } = duplicateBlock(blocks, id);
      setBlocks(tree);
      if (copy) {
        setSelectedId(copy);
        void syncLivePreview(tree);
        toast.success("Block duplicated in preview");
      }
    },
    remove: (id: string) => {
      const before = blocks;
      const label = labelOf(findBlock(blocks, id)?.block);
      const next = removeBlock(blocks, id);
      setBlocks(next);
      if (selectedId && (selectedId === id || !findBlock(next, selectedId))) {
        setSelectedId(null);
        setActiveTab("layers");
      }
      clearBlockErrors(id);
      void syncLivePreview(next);
      toast(`${label} removed`, {
        action: {
          label: "Undo",
          onClick: () => {
            setBlocks(before);
            void syncLivePreview(before);
          },
        },
      });
    },
    add: (parentId: string | null) => {
      setLibraryParentId(parentId);
      setActiveTab("elements");
    },
  };

  function addBlock(def: BlockDef, targetParentId: string | null = libraryParentId) {
    const parentId = targetParentId ?? null;
    const block: Block = { id: newBlockId(), type: def.type, props: defaultProps(def) };
    if (def.container) {
      if (def.type === "columns") {
        const colDef = allowedDefs.find((d) => d.type === "column");
        const colBase = colDef
          ? {
              ...defaultProps(colDef),
              padding: "md",
              borderStyle: "solid",
              borderWidth: 1,
              borderColor: "#E6DFD5",
              radius: "md",
            }
          : {};
        block.children = colDef
          ? [
              { id: newBlockId(), type: "column", props: { ...colBase, eyebrow: "Column 1" }, children: [] },
              { id: newBlockId(), type: "column", props: { ...colBase, eyebrow: "Column 2" }, children: [] },
            ]
          : [];
      } else {
        block.children = [];
      }
    }
    const list = parentId ? (findBlock(blocks, parentId)?.block.children ?? []) : blocks;
    const next = insertBlock(blocks, parentId, list.length, block);
    setBlocks(next);
    selectBlock(block.id!, true);
    setLibraryParentId(null);
    setLibraryDialogOpen(false);
    setAnnouncement(`${def.label} added`);
    void syncLivePreview(next);
    toast.success(`${def.label} added to preview`);
  }

  // Ready-made layouts / template sections
  const layouts = (() => {
    const cols = allowedDefs.find((d) => d.type === "columns");
    const stack = allowedDefs.find((d) => d.type === "content_stack");
    const image = allowedDefs.find((d) => d.type === "image");
    const secDef = allowedDefs.find((d) => d.type === "section");
    const colDef = allowedDefs.find((d) => d.type === "column");
    const headingDef = allowedDefs.find((d) => d.type === "heading_text");
    const btnDef = allowedDefs.find((d) => d.type === "button");
    if (!cols || !stack || !image) return [];
    const section = (elements: unknown[], background = "none"): Block => ({
      id: newBlockId(),
      type: "content_stack",
      props: { ...defaultProps(stack), background, elements },
    });
    const columns = (children: Block[], props: Record<string, unknown> = {}): Block => ({
      id: newBlockId(),
      type: "columns",
      props: { ...defaultProps(cols), gap: "lg", ratio: "equal", align: "center", ...props },
      children,
    });
    const add = (block: Block, select: Block, message: string) => {
      const next = insertBlock(blocks, null, blocks.length, block);
      setBlocks(next);
      selectBlock(select.id!, true);
      setAnnouncement(message);
      void syncLivePreview(next);
      toast.success(message);
    };
    return [
      ...(secDef && colDef && headingDef && btnDef
        ? [
            {
              key: "section-2-cols",
              label: "2-Column Section",
              hint: "Section with 2 empty bordered columns ready for your blocks",
              onPick: () => {
                const makeCol = (eyebrow: string): Block => ({
                  id: newBlockId(),
                  type: "column",
                  props: {
                    ...defaultProps(colDef),
                    padding: "md",
                    borderStyle: "solid",
                    borderWidth: 1,
                    borderColor: "#E6DFD5",
                    radius: "md",
                    eyebrow,
                  },
                  children: [],
                });
                const secBlock: Block = {
                  id: newBlockId(),
                  type: "section",
                  props: defaultProps(secDef),
                  children: [columns([makeCol("Column 1"), makeCol("Column 2")])],
                };
                add(secBlock, secBlock, "2-Column Section added");
              },
            },
            {
              key: "section-3-cols",
              label: "3-Column Section",
              hint: "Section with 3 empty bordered columns ready for your blocks",
              onPick: () => {
                const makeCol = (eyebrow: string): Block => ({
                  id: newBlockId(),
                  type: "column",
                  props: {
                    ...defaultProps(colDef),
                    padding: "md",
                    borderStyle: "solid",
                    borderWidth: 1,
                    borderColor: "#E6DFD5",
                    radius: "md",
                    eyebrow,
                  },
                  children: [],
                });
                const secBlock: Block = {
                  id: newBlockId(),
                  type: "section",
                  props: defaultProps(secDef),
                  children: [columns([makeCol("Column 1"), makeCol("Column 2"), makeCol("Column 3")])],
                };
                add(secBlock, secBlock, "3-Column Section added");
              },
            },
          ]
        : []),
      {
        key: "hero-split-composable",
        label: "Hero Split (Editable Blocks)",
        hint: "Built from Text section + Button + Image blocks so every piece is individually customizable",
        onPick: () => {
          const textStack = section([
            { kind: "eyebrow", text: "Autumn / Winter 2026" },
            { kind: "heading", text: "Objects Shaped by Hand,\nBuilt for Quiet Living", size: "xl", tag: "h1" },
            {
              kind: "text",
              text: "Small-batch textiles, wheel-thrown stoneware, and vegetable-tanned leather crafted with independent ateliers.",
              tone: "muted",
            },
          ]);
          const btn1: Block | null = btnDef
            ? {
                id: newBlockId(),
                type: "button",
                props: { ...defaultProps(btnDef), label: "Explore Collection", href: "/products", variant: "primary" },
              }
            : null;
          const photo: Block = {
            id: newBlockId(),
            type: "image",
            props: { ...defaultProps(image), shape: "landscape", size: "full", fit: "cover" },
          };
          const colBlock =
            colDef && btn1
              ? columns([
                  {
                    id: newBlockId(),
                    type: "column",
                    props: { ...defaultProps(colDef), gap: "md", align: "left", background: "none", padding: "md" },
                    children: [textStack, btn1],
                  },
                  {
                    id: newBlockId(),
                    type: "column",
                    props: { ...defaultProps(colDef), gap: "none", align: "center", background: "none", padding: "none" },
                    children: [photo],
                  },
                ])
              : columns([textStack, photo]);
          if (secDef) {
            const secBlock: Block = {
              id: newBlockId(),
              type: "section",
              props: { ...defaultProps(secDef), background: "light", padding: "lg", maxWidth: "wide" },
              children: [colBlock],
            };
            add(secBlock, btn1 ?? textStack, "Hero Split (Editable Blocks) added");
          } else {
            add(colBlock, textStack, "Hero Split (Editable Blocks) added");
          }
        },
      },
      {
        key: "text-image",
        label: "Text + image",
        hint: "Story text and a button on the left; a tall image on the right",
        onPick: () => {
          const text = section([
            { kind: "eyebrow", text: "About us" },
            { kind: "heading", text: "Fewer things,\n*made properly.*", size: "xl" },
            {
              kind: "text",
              text: "Tell your story here: who you are, what you make and why it's worth buying.",
              tone: "muted",
            },
            { kind: "button", label: "Shop the collection", href: "/products", style: "primary", buttonSize: "md" },
          ]);
          const photo: Block = {
            id: newBlockId(),
            type: "image",
            props: { ...defaultProps(image), shape: "portrait", captionStyle: "overlay" },
          };
          add(columns([text, photo]), text, "Text + image added");
        },
      },
      {
        key: "image-text",
        label: "Image + text",
        hint: "A tall image on the left; story text and a button on the right",
        onPick: () => {
          const text = section([
            { kind: "eyebrow", text: "Craftsmanship" },
            { kind: "heading", text: "Built for a lifetime.", size: "xl" },
            {
              kind: "text",
              text: "Every piece is cut, stitched and burnished by hand using heirloom materials.",
              tone: "muted",
            },
            { kind: "button", label: "Read our story", href: "/pages/about", style: "secondary", buttonSize: "md" },
          ]);
          const photo: Block = {
            id: newBlockId(),
            type: "image",
            props: { ...defaultProps(image), shape: "portrait", captionStyle: "overlay" },
          };
          add(columns([photo, text]), text, "Image + text added");
        },
      },
      {
        key: "story-quote",
        label: "Story with quote",
        hint: "Heading, paragraphs, note and a founder pull-quote",
        onPick: () => {
          const text = section([
            { kind: "eyebrow", text: "Our Philosophy" },
            { kind: "heading", text: "Made to be *repaired,* not\nreplaced.", size: "lg" },
            { kind: "text", text: "What you make, how, and what makes it last through generations.", tone: "muted" },
            {
              kind: "quote",
              text: "Quality is not an accident; it is the deliberate result of patient craftsmanship.",
              author: "Workshop Master",
            },
          ]);
          add(text, text, "Story with quote added");
        },
      },
      {
        key: "two-cards",
        label: "Two cards",
        hint: "A tinted call-to-action card and a contact card side by side",
        onPick: () => {
          const shop = section(
            [
              { kind: "eyebrow", text: "Start here" },
              { kind: "heading", text: "Find the piece *you'll keep.*", size: "lg" },
              {
                kind: "text",
                text: "Fast nationwide delivery and personal atelier customer support.",
                tone: "muted",
              },
              { kind: "button", label: "Shop the collection", href: "/products", style: "primary", buttonSize: "md" },
            ],
            "tinted",
          );
          const contact = section(
            [
              { kind: "eyebrow", text: "Talk to us" },
              { kind: "heading", text: "Custom repairs or *bespoke inquiries.*", size: "lg" },
              {
                kind: "details",
                rows: [
                  { label: "Workshop", value: "Atelier Studio, Gulshan" },
                  { label: "Email", value: "concierge@premium-ec.com" },
                ],
              },
              { kind: "button", label: "Contact atelier", href: "/pages/contact", style: "link" },
            ],
            "light",
          );
          add(columns([shop, contact], { align: "top" }), shop, "Two cards added");
        },
      },
      ...(secDef &&
      colDef &&
      headingDef &&
      allowedDefs.some((d) => d.type === "table_of_contents") &&
      allowedDefs.some((d) => d.type === "data_table")
        ? [
            {
              key: "privacy-policy-template",
              label: "Privacy Policy (Modular Blocks)",
              hint: "Editorial Privacy Policy built from editable Section, Columns, TOC, Text, Table & Callout blocks",
              onPick: () => {
                const sec1Id = newBlockId();
                const sec2Id = newBlockId();
                const sec3Id = newBlockId();
                const sec4Id = newBlockId();
                const heroSec: Block = {
                  id: newBlockId(),
                  type: "section",
                  props: { ...defaultProps(secDef), background: "custom", bgColor: "#F2ECE4", padding: "lg" },
                  children: [
                    columns(
                      [
                        {
                          id: newBlockId(),
                          type: "column",
                          props: { ...defaultProps(colDef) },
                          children: [
                            {
                              id: newBlockId(),
                              type: "heading_text",
                              props: {
                                ...defaultProps(headingDef),
                                eyebrow: "TRUST & DATA GOVERNANCE · PRIVACY v2.4 · Effective Dec 10, 2026",
                                heading: "Privacy Policy",
                                body: "How Voryntis collects, isolates, and protects merchant store data, end-customer checkout records, and developer API telemetry.",
                                size: "large",
                              },
                            },
                          ],
                        },
                        {
                          id: newBlockId(),
                          type: "column",
                          props: {
                            ...defaultProps(colDef),
                            background: "custom",
                            bgColor: "#FFFFFF",
                            padding: "md",
                            borderStyle: "solid",
                            borderWidth: 1,
                            borderColor: "#E6DFD5",
                            radius: "md",
                          },
                          children: [
                            {
                              id: newBlockId(),
                              type: "heading_text",
                              props: {
                                ...defaultProps(headingDef),
                                eyebrow: "DATA PROTECTION",
                                heading: "Tenant Isolation Guarantee",
                                body: "Every merchant storefront operates with logically isolated catalog, order, and CRM records.",
                                size: "medium",
                              },
                            },
                          ],
                        },
                      ],
                      { ratio: "67-33", align: "top", gap: "lg" },
                    ),
                  ],
                };
                const bodySec: Block = {
                  id: newBlockId(),
                  type: "section",
                  props: { ...defaultProps(secDef), padding: "lg" },
                  children: [
                    columns(
                      [
                        {
                          id: newBlockId(),
                          type: "column",
                          props: { ...defaultProps(colDef), gap: "md", sticky: true },
                          children: [
                            {
                              id: newBlockId(),
                              type: "table_of_contents",
                              props: {
                                heading: "TABLE OF CONTENTS",
                                items: [
                                  { label: "Information We Collect", anchor: `#${sec1Id}` },
                                  { label: "Payments & Financial Data", anchor: `#${sec2Id}` },
                                  { label: "Data Retention Schedule", anchor: `#${sec3Id}` },
                                  { label: "Contact & Policy Updates", anchor: `#${sec4Id}` },
                                ],
                              },
                            },
                            {
                              id: newBlockId(),
                              type: "column",
                              props: {
                                ...defaultProps(colDef),
                                background: "custom",
                                bgColor: "#006E65",
                                textColor: "#FBF6EF",
                                padding: "md",
                                radius: "md",
                              },
                              children: [
                                {
                                  id: newBlockId(),
                                  type: "heading_text",
                                  props: {
                                    ...defaultProps(headingDef),
                                    eyebrow: "PRIVACY DESK",
                                    heading: "Data & Privacy Requests",
                                    body: "Need a Data Processing Addendum (DPA) or data export request?\n\nprivacy@voryntis.com",
                                    size: "medium",
                                  },
                                },
                              ],
                            },
                          ],
                        },
                        {
                          id: newBlockId(),
                          type: "column",
                          props: { ...defaultProps(colDef), gap: "md" },
                          children: [
                            {
                              id: sec1Id,
                              type: "heading_text",
                              props: {
                                ...defaultProps(headingDef),
                                eyebrow: "01 · COLLECTION",
                                heading: "Information We Collect",
                                body: "When you register or place an order, we collect account details, shipping addresses, and order records.",
                                size: "medium",
                              },
                            },
                            {
                              id: sec2Id,
                              type: "heading_text",
                              props: {
                                ...defaultProps(headingDef),
                                eyebrow: "02 · PAYMENTS",
                                heading: "Payments & Financial Data",
                                body: "Card transactions, bKash, and Nagad authorizations are processed via PCI-DSS compliant gateway tokens.",
                                size: "medium",
                              },
                            },
                            {
                              id: sec3Id,
                              type: "heading_text",
                              props: {
                                ...defaultProps(headingDef),
                                eyebrow: "03 · RETENTION",
                                heading: "Data Retention Schedule",
                                body: "We retain store records only as long as needed for active operations and statutory tax compliance.",
                                size: "medium",
                              },
                            },
                            {
                              id: newBlockId(),
                              type: "data_table",
                              props: {
                                tableCsv:
                                  "Data Category | Retention Window | Deletion Method\nStorefront & Catalog | Active + 30 days | Automated purge\nOrder & Tax Invoices | 7 years | Encrypted archive",
                              },
                            },
                            {
                              id: sec4Id,
                              type: "heading_text",
                              props: {
                                ...defaultProps(headingDef),
                                eyebrow: "04 · CONTACT",
                                heading: "Contact & Policy Updates",
                                body: "Direct privacy inquiries to privacy@voryntis.com.",
                                size: "medium",
                              },
                            },
                          ],
                        },
                      ],
                      { ratio: "33-67", align: "top", gap: "lg" },
                    ),
                  ],
                };
                const next = [...blocks, heroSec, bodySec];
                setBlocks(next);
                selectBlock(heroSec.id!, true);
                setLibraryParentId(null);
                setLibraryDialogOpen(false);
                void syncLivePreview(next);
                toast.success("Privacy Policy modular blocks added");
              },
            },
            {
              key: "terms-conditions-template",
              label: "Terms & Conditions (Modular Blocks)",
              hint: "Editorial Terms & Conditions built from editable Section, Columns, TOC, Text, Table & Callout blocks",
              onPick: () => {
                const sec1Id = newBlockId();
                const sec2Id = newBlockId();
                const sec3Id = newBlockId();
                const sec4Id = newBlockId();
                const heroSec: Block = {
                  id: newBlockId(),
                  type: "section",
                  props: {
                    ...defaultProps(secDef),
                    background: "custom",
                    bgColor: "#3B281C",
                    textColor: "#F6E1CE",
                    padding: "lg",
                  },
                  children: [
                    columns(
                      [
                        {
                          id: newBlockId(),
                          type: "column",
                          props: { ...defaultProps(colDef) },
                          children: [
                            {
                              id: newBlockId(),
                              type: "heading_text",
                              props: {
                                ...defaultProps(headingDef),
                                eyebrow: "PLATFORM AGREEMENT · TERMS v2.4 · Effective Dec 10, 2026",
                                heading: "Terms & Conditions",
                                body: "The commercial terms governing your use of Voryntis storefronts, custom domain SSL provisioning, subscription tiers, and APIs.",
                                size: "large",
                              },
                            },
                          ],
                        },
                        {
                          id: newBlockId(),
                          type: "column",
                          props: {
                            ...defaultProps(colDef),
                            background: "custom",
                            bgColor: "#533A2A",
                            textColor: "#F6E1CE",
                            padding: "md",
                            borderStyle: "solid",
                            borderWidth: 1,
                            borderColor: "#B89C82",
                            radius: "md",
                          },
                          children: [
                            {
                              id: newBlockId(),
                              type: "heading_text",
                              props: {
                                ...defaultProps(headingDef),
                                eyebrow: "TRIAL TERMS",
                                heading: "14-Day Free Trial",
                                body: "All new stores begin with a 14-day trial. Cancel before trial end in /admin with zero charges.",
                                size: "medium",
                              },
                            },
                          ],
                        },
                      ],
                      { ratio: "67-33", align: "top", gap: "lg" },
                    ),
                  ],
                };
                const bodySec: Block = {
                  id: newBlockId(),
                  type: "section",
                  props: { ...defaultProps(secDef), padding: "lg" },
                  children: [
                    columns(
                      [
                        {
                          id: newBlockId(),
                          type: "column",
                          props: { ...defaultProps(colDef), gap: "md", sticky: true },
                          children: [
                            {
                              id: newBlockId(),
                              type: "table_of_contents",
                              props: {
                                heading: "AGREEMENT CLAUSES",
                                items: [
                                  { label: "Account & Store Provisioning", anchor: `#${sec1Id}` },
                                  { label: "Subscriptions, Quotas & Billing", anchor: `#${sec2Id}` },
                                  { label: "Limitation of Liability", anchor: `#${sec3Id}` },
                                  { label: "Governing Law & Notices", anchor: `#${sec4Id}` },
                                ],
                              },
                            },
                            {
                              id: newBlockId(),
                              type: "column",
                              props: {
                                ...defaultProps(colDef),
                                background: "custom",
                                bgColor: "#4D0F28",
                                textColor: "#FFFFFF",
                                padding: "md",
                                radius: "md",
                              },
                              children: [
                                {
                                  id: newBlockId(),
                                  type: "heading_text",
                                  props: {
                                    ...defaultProps(headingDef),
                                    eyebrow: "LEGAL & COMPLIANCE",
                                    heading: "Enterprise & Legal Desk",
                                    body: "Questions about Enterprise Pro SLAs, B2B wholesale terms, or custom billing?\n\nlegal@voryntis.com",
                                    size: "medium",
                                  },
                                },
                              ],
                            },
                          ],
                        },
                        {
                          id: newBlockId(),
                          type: "column",
                          props: { ...defaultProps(colDef), gap: "md" },
                          children: [
                            {
                              id: sec1Id,
                              type: "heading_text",
                              props: {
                                ...defaultProps(headingDef),
                                eyebrow: "01 · ELIGIBILITY",
                                heading: "Account & Store Provisioning",
                                body: "By creating a store on Voryntis, you confirm that you are at least 18 years old and authorized to bind your business entity.",
                                size: "medium",
                              },
                            },
                            {
                              id: sec2Id,
                              type: "heading_text",
                              props: {
                                ...defaultProps(headingDef),
                                eyebrow: "02 · BILLING & QUOTAS",
                                heading: "Subscriptions, Quotas & Billing",
                                body: "Plans renew automatically on a monthly or annual cycle in BDT or USD.",
                                size: "medium",
                              },
                            },
                            {
                              id: newBlockId(),
                              type: "data_table",
                              props: {
                                tableCsv:
                                  "Plan Tier | Rate (BDT) | Included Capabilities\nStarter | ৳1,990/mo | COD · Free subdomain\nGrowth | ৳4,990/mo | Custom domain · bKash/Nagad/Cards · EN/BN\nEnterprise Pro | ৳9,990/mo | Multi-currency · B2B wholesale · API",
                              },
                            },
                            {
                              id: sec3Id,
                              type: "heading_text",
                              props: {
                                ...defaultProps(headingDef),
                                eyebrow: "03 · LIABILITY",
                                heading: "Limitation of Liability",
                                body: "To the maximum extent permitted by law, Voryntis is not liable for indirect lost profits or third-party outages.",
                                size: "medium",
                              },
                            },
                            {
                              id: sec4Id,
                              type: "heading_text",
                              props: {
                                ...defaultProps(headingDef),
                                eyebrow: "04 · NOTICES",
                                heading: "Governing Law & Legal Notices",
                                body: "Legal notices may be sent to legal@voryntis.com.",
                                size: "medium",
                              },
                            },
                          ],
                        },
                      ],
                      { ratio: "33-67", align: "top", gap: "lg" },
                    ),
                  ],
                };
                const next = [...blocks, heroSec, bodySec];
                setBlocks(next);
                selectBlock(heroSec.id!, true);
                setLibraryParentId(null);
                setLibraryDialogOpen(false);
                void syncLivePreview(next);
                toast.success("Terms & Conditions modular blocks added");
              },
            },
          ]
        : []),
    ];
  })();

  const selected = selectedId ? findBlock(blocks, selectedId) : null;
  const state = pageState(page);

  // Grouped block definitions for Elements tab
  const categorizedBlocks = useMemo(() => {
    const q = blockSearch.trim().toLowerCase();
    const categories: Record<string, BlockDef[]> = {
      "Hero & Banners": [],
      "Media & Showcase": [],
      "Commerce": [],
      "Content & Structure": [],
      "Advanced": [],
    };

    allowedDefs.forEach((d) => {
      const meta = BLOCK_CATALOG_META[d.type];
      const category = meta?.category ?? (d.group ? d.group.charAt(0).toUpperCase() + d.group.slice(1) : "Other");
      const match =
        !q ||
        d.label.toLowerCase().includes(q) ||
        d.type.toLowerCase().includes(q) ||
        meta?.description?.toLowerCase().includes(q);

      if (match) {
        if (!categories[category]) categories[category] = [];
        categories[category]!.push(d);
      }
    });

    return categories;
  }, [allowedDefs, blockSearch]);

  const refreshPreview = async () => {
    setFrameLoading(true);
    if (dirty) {
      await saveDraft({}, true);
    } else {
      await fetchPreviewToken();
      setPreviewKey(Date.now());
    }
  };

  // Helper for rendering single draggable block row in Layers
  const renderLayerRow = (block: Block, index: number, siblings: Block[], parentId: string | null = null) => {
    const def = defsByType.get(block.type);
    const meta = BLOCK_CATALOG_META[block.type];
    const IconComp = meta?.icon ?? BlocksIcon;
    const isSelected = selectedId === block.id;
    const hasError = errorIds.has(block.id!);
    const summary = blockSummary(block);
    const isDragging = draggingId === block.id;
    const isDragOver = dragTarget?.id === block.id;
    const isContainer = Boolean(def?.container || (block.children && block.children.length > 0));
    const isCollapsed = isContainer && !!block.id && collapsedIds.has(block.id);
    const childCount = block.children?.length ?? 0;

    return (
      <div key={block.id} className="space-y-1">
        <div
          onClick={() => {
            if (wasDraggingRef.current) return;
            setSelectedId(block.id!);
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            selectBlock(block.id!, true);
          }}
          onDragOver={(e) => {
            if (!draggingId || draggingId === block.id) return;
            e.preventDefault();
            e.stopPropagation();
            e.dataTransfer.dropEffect = "move";
            const rect = e.currentTarget.getBoundingClientRect();
            const pos = e.clientY < rect.top + rect.height / 2 ? "before" : "after";
            setDragTarget({ id: block.id!, pos });
          }}
          onDragLeave={(e) => {
            e.stopPropagation();
            if (dragTarget?.id === block.id) {
              setDragTarget(null);
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!draggingId || draggingId === block.id) {
              setDraggingId(null);
              setDragTarget(null);
              return;
            }
            const fromLoc = findBlock(blocks, draggingId);
            const toLoc = findBlock(blocks, block.id!);
            if (fromLoc && toLoc) {
              const targetIndex = dragTarget?.pos === "after" ? toLoc.index + 1 : toLoc.index;
              const next = moveBlock(blocks, draggingId, toLoc.parentId, targetIndex);
              setBlocks(next);
              setSelectedId(draggingId);
              void syncLivePreview(next);
              toast.success("Block moved in preview");
            }
            setDraggingId(null);
            setDragTarget(null);
          }}
          className={cn(
            "group flex items-center gap-2 rounded-lg border p-2 text-left cursor-pointer transition-all relative select-none",
            isSelected
              ? "bg-accent border-primary/50 text-accent-foreground shadow-2xs ring-1 ring-primary/20"
              : "bg-card/70 hover:bg-accent/40 border-border/80",
            hasError && "border-destructive/60 bg-destructive/5",
            isDragging && "opacity-40 border-dashed border-primary/50 bg-primary/5",
            isDragOver && dragTarget?.pos === "before" && "border-t-2 border-t-primary shadow-[0_-2px_0_var(--primary)]",
            isDragOver && dragTarget?.pos === "after" && "border-b-2 border-b-primary shadow-[0_2px_0_var(--primary)]",
          )}
        >
          {/* Grip handle with active drag & drop */}
          <div
            draggable={!readOnly}
            onDragStart={(e) => {
              e.stopPropagation();
              wasDraggingRef.current = true;
              e.dataTransfer.setData("text/plain", block.id!);
              e.dataTransfer.effectAllowed = "move";
              setDraggingId(block.id!);
            }}
            onDragEnd={() => {
              setDraggingId(null);
              setDragTarget(null);
              setTimeout(() => {
                wasDraggingRef.current = false;
              }, 150);
            }}
            className={cn(
              "cursor-grab active:cursor-grabbing p-1 -m-1 shrink-0",
              isSelected
                ? "text-accent-foreground/80 hover:text-accent-foreground"
                : "text-muted-foreground/50 hover:text-foreground",
            )}
            title="Drag to reorder block"
          >
            <GripVerticalIcon className="size-3.5" />
          </div>

          {isContainer && block.id && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleCollapse(block.id!);
              }}
              aria-label={isCollapsed ? "Expand layer" : "Collapse layer"}
              title={isCollapsed ? "Expand" : "Collapse"}
              className={cn(
                "shrink-0 rounded p-0.5 transition-colors",
                isSelected
                  ? "text-accent-foreground/80 hover:bg-accent-foreground/15 hover:text-accent-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {isCollapsed ? <ChevronRightIcon className="size-3.5" /> : <ChevronDownIcon className="size-3.5" />}
            </button>
          )}

          <div
            className={cn(
              "size-7 rounded-md flex items-center justify-center shrink-0",
              isSelected ? "bg-accent-foreground/15 text-accent-foreground" : "bg-muted text-muted-foreground",
            )}
          >
            <IconComp className="size-3.5" />
          </div>

          <div className="flex-1 min-w-0 pr-1">
            <div className="flex items-center gap-1.5">
              <span className="font-medium text-xs truncate">{def?.label ?? block.type}</span>
              {isCollapsed && childCount > 0 && (
                <span
                  className={cn(
                    "rounded px-1 py-0 text-[9px] font-medium tabular-nums",
                    isSelected ? "bg-accent-foreground/15 text-accent-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {childCount}
                </span>
              )}
              {hasError && <span className="size-1.5 rounded-full bg-destructive shrink-0" />}
            </div>
            {summary && (
              <p
                className={cn(
                  "text-[10px] truncate leading-normal",
                  isSelected ? "text-accent-foreground/80" : "text-muted-foreground",
                )}
              >
                {summary}
              </p>
            )}
          </div>

          {/* Quick row actions */}
          <div className="flex items-center gap-0.5 shrink-0 opacity-90 group-hover:opacity-100">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              disabled={readOnly || index === 0}
              onClick={(e) => {
                e.stopPropagation();
                actions.moveBy(block.id!, -1);
              }}
              title="Move up"
              className={cn(
                "size-5.5",
                isSelected
                  ? "text-accent-foreground/85 hover:text-accent-foreground hover:bg-accent-foreground/15"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <ChevronUpIcon className="size-3" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              disabled={readOnly || index === siblings.length - 1}
              onClick={(e) => {
                e.stopPropagation();
                actions.moveBy(block.id!, 1);
              }}
              title="Move down"
              className={cn(
                "size-5.5",
                isSelected
                  ? "text-accent-foreground/85 hover:text-accent-foreground hover:bg-accent-foreground/15"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <ChevronDownIcon className="size-3" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              disabled={readOnly}
              onClick={(e) => {
                e.stopPropagation();
                selectBlock(block.id!, true);
              }}
              title="Edit block settings"
              className={cn(
                "size-5.5",
                isSelected
                  ? "text-accent-foreground/85 hover:text-accent-foreground hover:bg-accent-foreground/15"
                  : "text-muted-foreground hover:bg-primary/10 hover:text-primary",
              )}
            >
              <SlidersHorizontalIcon className="size-3" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              disabled={readOnly}
              onClick={(e) => {
                e.stopPropagation();
                actions.duplicate(block.id!);
              }}
              title="Duplicate block"
              className={cn(
                "size-5.5",
                isSelected
                  ? "text-accent-foreground/85 hover:text-accent-foreground hover:bg-accent-foreground/15"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <CopyIcon className="size-3" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              disabled={readOnly}
              onClick={(e) => {
                e.stopPropagation();
                actions.remove(block.id!);
              }}
              title="Delete block"
              className={cn(
                "size-5.5",
                isSelected
                  ? "text-red-200 hover:text-white hover:bg-red-500/25"
                  : "text-destructive/70 hover:text-destructive",
              )}
            >
              <Trash2Icon className="size-3" />
            </Button>
          </div>
        </div>

        {/* Nested container children (e.g. Section, Columns, Column, Tabs) */}
        {isContainer && !isCollapsed && (
          <div className="pl-2.5 ml-2 my-1 border-l-2 border-primary/20 space-y-1.5">
            {block.children?.map((child, childIdx) => {
              const tabItems =
                block.type === "tabs" && Array.isArray(block.props?.items)
                  ? (block.props.items as Array<{ title?: string }>)
                  : null;
              const explicitTab = (child.settings as { tabIndex?: number } | undefined)?.tabIndex;
              const assignedTabIdx =
                typeof explicitTab === "number" && explicitTab >= 1
                  ? explicitTab - 1
                  : tabItems && childIdx < tabItems.length
                    ? childIdx
                    : -1;

              return (
                <div key={child.id} className="space-y-1">
                  {renderLayerRow(child, childIdx, block.children!, block.id!)}
                  {tabItems && !readOnly && (
                    <div className="flex items-center gap-1.5 pl-2 pr-1">
                      <span className="text-[10px] text-muted-foreground shrink-0">Show in tab:</span>
                      <select
                        aria-label={`Assign ${child.type} to tab`}
                        value={assignedTabIdx >= 0 ? String(assignedTabIdx) : ""}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          const val = e.target.value;
                          const nextTabIndex = val === "" ? undefined : Number(val) + 1;
                          const next = updateBlock(blocks, child.id!, (b) => {
                            const nextSettings = { ...(b.settings ?? {}) } as Record<string, unknown>;
                            if (nextTabIndex === undefined) delete nextSettings.tabIndex;
                            else nextSettings.tabIndex = nextTabIndex;
                            return { ...b, settings: nextSettings };
                          });
                          setBlocks(next);
                          void syncLivePreview(next);
                        }}
                        className="h-6 flex-1 min-w-0 rounded border bg-background px-1.5 text-[11px] text-foreground"
                      >
                        <option value="">Not assigned</option>
                        {tabItems.map((it, tIdx) => (
                          <option key={tIdx} value={String(tIdx)}>
                            Tab {tIdx + 1} · {it.title || `Item ${tIdx + 1}`}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              );
            })}
            {def?.container && !readOnly && hasRoom(blocks, block.id!) && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLibraryParentId(block.id!);
                  setActiveTab("elements");
                }}
                className="flex w-full items-center gap-1.5 rounded-md border border-dashed border-border/80 px-2 py-1 text-[11px] font-medium text-muted-foreground hover:border-primary/50 hover:bg-accent/50 hover:text-foreground transition-colors"
              >
                <PlusIcon className="size-3" />
                <span>Add block to {def.label}</span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col h-dvh w-screen overflow-hidden bg-background select-none">
      {/* 1. TOP HEADER BAR (Elementor Style) */}
      <header className="h-13 shrink-0 border-b bg-background/95 backdrop-blur px-3 sm:px-4 flex items-center justify-between z-30 shadow-xs">
        {/* Left: Back & Page Title info */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/admin/pages"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            title="Exit editor to Pages list"
          >
            <ArrowLeftIcon className="size-4" />
            <span className="font-semibold text-foreground">Pages</span>
          </Link>
          <span className="text-muted-foreground/40 font-light select-none">/</span>
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-semibold truncate max-w-44 sm:max-w-xs text-foreground" title={title}>
              {title}
            </span>
            <Badge variant="outline" className="text-[10px] uppercase font-mono tracking-wider hidden sm:inline-flex">
              {KIND_LABEL[page.kind]}
            </Badge>
            {isAutoSaving ? (
              <Badge variant="secondary" className="gap-1 text-[11px] text-primary font-medium">
                <Loader2Icon className="size-3 animate-spin" /> Saving…
              </Badge>
            ) : dirty ? (
              <Badge variant="secondary" className="gap-1 text-[11px] text-amber-700 dark:text-amber-300 font-medium">
                <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" /> Unsaved
              </Badge>
            ) : page.status === "ACTIVE" ? (
              <Badge
                variant="outline"
                className="gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 border-emerald-500/40"
              >
                <span className="size-1.5 rounded-full bg-emerald-500" /> Live
              </Badge>
            ) : (
              <Badge variant={STATE_BADGE[state]} className="text-[11px]">
                {PAGE_STATE_LABEL[state]}
              </Badge>
            )}
          </div>
        </div>

        {/* Center: Device Switcher & Preview Controls */}
        <div className="hidden md:flex items-center gap-1.5">
          <div className="flex items-center bg-muted/60 p-0.5 rounded-lg border shadow-2xs" role="group" aria-label="Responsive device">
            {DEVICES.map((d) => (
              <Button
                key={d.id}
                size="icon-xs"
                variant={device === d.id ? "secondary" : "ghost"}
                aria-pressed={device === d.id}
                onClick={() => setDevice(d.id)}
                title={d.hint}
                className={cn("size-7 transition-all", device === d.id && "bg-background text-foreground shadow-2xs font-medium")}
              >
                <d.icon className="size-3.5" />
                <span className="sr-only">{d.label}</span>
              </Button>
            ))}
          </div>

          {segments.length > 1 && (
            <Select value={activeSegment ?? ""} onValueChange={(v) => v && setChosenSegment(String(v))}>
              <SelectTrigger size="sm" aria-label="Language & market" className="h-7 text-xs w-32">
                <SelectValue>{activeSegment ? segmentLabel(activeSegment) : "Market"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {segments.map((s) => (
                  <SelectItem key={s} value={s} className="text-xs">
                    {segmentLabel(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Button
            size="icon-xs"
            variant="ghost"
            onClick={() => void refreshPreview()}
            disabled={busy}
            title="Save draft and refresh live preview"
            className="size-7"
          >
            <RefreshCwIcon className={cn("size-3.5", (busy || frameLoading) && "animate-spin text-primary")} />
            <span className="sr-only">Refresh preview</span>
          </Button>

          {previewUrl && (
            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex size-7 items-center justify-center rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              title="Open storefront preview in new tab"
            >
              <ExternalLinkIcon className="size-3.5" />
              <span className="sr-only">Open preview in new tab</span>
            </a>
          )}
        </div>

        {/* Right: Actions (Save Draft, Publish, Settings) */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            size="sm"
            variant={activeTab === "settings" ? "secondary" : "ghost"}
            className="gap-1.5 h-8 text-xs"
            onClick={() => setActiveTab(activeTab === "settings" ? "layers" : "settings")}
            title="Page details & SEO"
          >
            <SettingsIcon className="size-3.5" />
            <span className="hidden sm:inline">Settings</span>
          </Button>

          {!readOnly && (
            <Button
              size="sm"
              variant={dirty ? "default" : "outline"}
              disabled={busy || !dirty}
              onClick={() => void saveDraft()}
              className="h-8 gap-1.5 text-xs font-medium"
              title="Save draft (Ctrl+S)"
            >
              {isAutoSaving || save.isLoading ? (
                <>
                  <Loader2Icon className="size-3.5 animate-spin" /> Saving…
                </>
              ) : dirty ? (
                <>Save draft</>
              ) : (
                <>
                  <CheckCircle2Icon className="size-3.5 text-emerald-500" /> Saved
                </>
              )}
            </Button>
          )}

          {canWrite && (
            <div className="flex items-center gap-1.5">
              <PublishDialog page={page} dirty={dirty} disabled={readOnly || busy} onPublish={publish} />
              <ScheduleDialog page={page} disabled={readOnly || busy} onSchedule={schedule} />
              <StatusActions page={page} disabled={readOnly || busy} onStatus={unpublish} />
            </div>
          )}
        </div>
      </header>

      {/* 2. MAIN BODY (Elementor Left Sidebar + Live Canvas Preview) */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* LEFT ELEMENTOR PANEL (~380px) */}
        <aside
          className="w-[360px] sm:w-[380px] shrink-0 border-r bg-card flex flex-col h-full overflow-hidden shadow-xs z-20"
          aria-label="Page Customizer Panel"
        >
          {/* Panel Top Tabs (Elementor Style) */}
          <div className="h-11 shrink-0 border-b bg-muted/30 px-2 flex items-center justify-between">
            <div className="grid grid-cols-4 w-full gap-1">
              <button
                type="button"
                onClick={() => setActiveTab("elements")}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-colors",
                  activeTab === "elements"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
                title="Add blocks & layout templates"
              >
                <LayoutGridIcon className="size-3.5" />
                <span>Elements</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("layers")}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-colors relative",
                  activeTab === "layers"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
                title="Page structure outline & reordering"
              >
                <LayersIcon className="size-3.5" />
                <span>Layers</span>
                {blocks.length > 0 && (
                  <span className="text-[10px] px-1 rounded-full bg-muted font-mono">{blocks.length}</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("edit")}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-colors",
                  activeTab === "edit"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
                title="Edit selected block styles & content"
              >
                <SlidersHorizontalIcon className="size-3.5" />
                <span>Edit</span>
                {selected && <span className="size-1.5 rounded-full bg-primary" />}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("settings")}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-colors",
                  activeTab === "settings"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
                title="Page details, SEO & versions"
              >
                <SettingsIcon className="size-3.5" />
                <span>Settings</span>
              </button>
            </div>
          </div>

          {/* Panel Scrollable Content */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 select-text [scrollbar-width:thin]">
            {/* TAB 1: ELEMENTS (Widget Library) */}
            {activeTab === "elements" && (
              <div className="space-y-5">
                {libraryParentId && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs">
                    <span className="truncate font-medium text-foreground">
                      Adding into:{" "}
                      <span className="text-primary">
                        {labelOf(findBlock(blocks, libraryParentId)?.block)}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setLibraryParentId(null)}
                      className="shrink-0 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                    >
                      × Root
                    </button>
                  </div>
                )}
                {/* Search */}
                <div className="relative">
                  <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Search widgets & blocks…"
                    value={blockSearch}
                    onChange={(e) => setBlockSearch(e.target.value)}
                    className="pl-8 h-8 text-xs bg-muted/40"
                  />
                  {blockSearch && (
                    <button
                      type="button"
                      onClick={() => setBlockSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground"
                    >
                      ×
                    </button>
                  )}
                </div>

                {/* Ready-made Layout Templates (if no search) */}
                {!blockSearch && layouts.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase flex items-center justify-between">
                      <span>Ready-made Layouts</span>
                      <SparklesIcon className="size-3 text-amber-500" />
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      {layouts.map((s) => (
                        <button
                          key={s.key}
                          type="button"
                          disabled={readOnly}
                          onClick={s.onPick}
                          className="rounded-lg border border-dashed p-2.5 text-left transition-all hover:bg-accent hover:border-accent group focus-visible:ring-1 focus-visible:ring-ring"
                        >
                          <span className="block font-medium text-xs text-foreground group-hover:text-accent-foreground">
                            {s.label}
                          </span>
                          <span className="block text-[10px] text-muted-foreground group-hover:text-accent-foreground/80 line-clamp-2 mt-0.5 leading-snug">
                            {s.hint}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Categorized Blocks */}
                {Object.entries(categorizedBlocks).map(([category, items]) => {
                  if (items.length === 0) return null;
                  return (
                    <div key={category} className="space-y-2">
                      <h3 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {category}
                      </h3>
                      <div className="grid grid-cols-1 gap-1.5">
                        {items.map((d) => {
                          const meta = BLOCK_CATALOG_META[d.type];
                          const IconComp = meta?.icon ?? BlocksIcon;
                          return (
                            <div
                              key={d.type}
                              className="group relative flex items-center gap-2.5 rounded-lg border bg-card/60 p-2 text-left transition-all hover:bg-accent hover:border-accent hover:shadow-2xs"
                            >
                              <button
                                type="button"
                                disabled={readOnly}
                                onClick={() => addBlock(d)}
                                className="flex flex-1 items-center gap-2.5 min-w-0 text-left outline-none"
                              >
                                <div className="size-8 rounded-md bg-muted/80 flex items-center justify-center shrink-0 text-foreground group-hover:bg-accent-foreground/15 group-hover:text-accent-foreground transition-colors">
                                  <IconComp className="size-4" />
                                </div>
                                <div className="flex-1 min-w-0 pr-6">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-medium text-xs text-foreground group-hover:text-accent-foreground truncate">{d.label}</span>
                                    {meta?.badge && (
                                      <Badge variant="secondary" className="text-[9px] px-1 py-0 h-3.5 bg-primary/10 text-primary group-hover:bg-accent-foreground/20 group-hover:text-accent-foreground">
                                        {meta.badge}
                                      </Badge>
                                    )}
                                  </div>
                                  <p className="text-[10px] text-muted-foreground group-hover:text-accent-foreground/80 truncate leading-normal">
                                    {meta?.description ?? d.type}
                                  </p>
                                </div>
                              </button>

                              {hasPreview(d.type) && (
                                <BlockPreviewButton
                                  type={d.type}
                                  label={d.label}
                                  className="absolute right-1.5 top-1/2 -translate-y-1/2 size-7 text-muted-foreground hover:text-foreground"
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 2: LAYERS (Navigator Outline with Drag & Drop) */}
            {activeTab === "layers" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b">
                  <div className="space-y-0.5">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Page Structure
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      {blocks.length} {blocks.length === 1 ? "block" : "blocks"} total · drag handle to reorder
                    </p>
                  </div>
                  {!readOnly && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!hasRoom(blocks, null)}
                      onClick={() => {
                        setLibraryParentId(null);
                        setActiveTab("elements");
                      }}
                      className="h-7 text-xs gap-1"
                    >
                      <PlusIcon className="size-3" /> Add Block
                    </Button>
                  )}
                </div>

                {blocks.length === 0 ? (
                  <div className="rounded-xl border border-dashed p-8 text-center space-y-3 bg-muted/20">
                    <div className="size-10 rounded-full bg-muted mx-auto flex items-center justify-center text-muted-foreground">
                      <LayoutGridIcon className="size-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-foreground">No blocks on this page yet</p>
                      <p className="text-[11px] text-muted-foreground">
                        Browse the Elements tab to insert hero banners, sliders, logos or content.
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setActiveTab("elements")}
                      className="text-xs h-8"
                    >
                      Add your first block
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {collectContainerIds(blocks).length > 0 && (
                      <div className="flex items-center justify-end gap-1 pb-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setCollapsedIds(new Set())}
                          disabled={collapsedIds.size === 0}
                          className="h-6 px-2 text-[11px] text-muted-foreground"
                        >
                          Expand all
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setCollapsedIds(new Set(collectContainerIds(blocks)))}
                          className="h-6 px-2 text-[11px] text-muted-foreground"
                        >
                          Collapse all
                        </Button>
                      </div>
                    )}
                    {blocks.map((block, i) => renderLayerRow(block, i, blocks, null))}

                    {/* Bottom Dropzone when dragging to the end of the page */}
                    {draggingId && (
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          e.dataTransfer.dropEffect = "move";
                          setDragTarget({ id: "__end__", pos: "after" });
                        }}
                        onDragLeave={(e) => {
                          e.stopPropagation();
                          if (dragTarget?.id === "__end__") setDragTarget(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (draggingId) {
                            const next = moveBlock(blocks, draggingId, null, blocks.length);
                            setBlocks(next);
                            setSelectedId(draggingId);
                            void syncLivePreview(next);
                            toast.success("Block moved to end in preview");
                          }
                          setDraggingId(null);
                          setDragTarget(null);
                        }}
                        className={cn(
                          "rounded-lg border-2 border-dashed py-3 px-4 text-center text-xs transition-colors my-2 cursor-pointer",
                          dragTarget?.id === "__end__"
                            ? "border-primary bg-primary/15 text-primary font-semibold ring-2 ring-primary/30"
                            : "border-muted-foreground/30 text-muted-foreground bg-muted/20 hover:border-primary/40",
                        )}
                      >
                        Drop here to place at the end of the page
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: EDIT (Inspector for Selected Block) */}
            {activeTab === "edit" && (
              <div>
                {selected ? (
                  <div className="space-y-4">
                    {/* Header with back button & block type */}
                    <div className="flex items-center justify-between pb-3 border-b">
                      <div className="flex items-center gap-2 min-w-0">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setActiveTab("layers")}
                          className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1"
                        >
                          <ArrowLeftIcon className="size-3.5" />
                          <span>Layers</span>
                        </Button>
                        <span className="text-muted-foreground/40 font-light">|</span>
                        <div className="min-w-0">
                          <h2 className="text-xs font-semibold truncate text-foreground">
                            {defsByType.get(selected.block.type)?.label ?? selected.block.type}
                          </h2>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {hasPreview(selected.block.type) && (
                          <BlockPreviewButton
                            type={selected.block.type}
                            label={defsByType.get(selected.block.type)?.label ?? selected.block.type}
                          />
                        )}
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          disabled={readOnly}
                          onClick={() => actions.duplicate(selected.block.id!)}
                          title="Duplicate block"
                          className="size-7 text-muted-foreground hover:text-foreground"
                        >
                          <CopyIcon className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          disabled={readOnly}
                          onClick={() => actions.remove(selected.block.id!)}
                          title="Delete block"
                          className="size-7 text-destructive hover:text-destructive"
                        >
                          <Trash2Icon className="size-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Block Inspector Form */}
                    <BlockInspector
                      key={selected.block.id}
                      block={selected.block}
                      def={defsByType.get(selected.block.type)}
                      errors={blockErrors(selected.block.id!)}
                      readOnly={readOnly}
                      onChange={(next) => {
                        const nextTree = updateBlock(blocks, next.id!, () => next);
                        setBlocks(nextTree);
                        clearBlockErrors(next.id!);

                        // Fast debounced live preview without saving to DB
                        if (debouncedSaveRef.current) clearTimeout(debouncedSaveRef.current);
                        debouncedSaveRef.current = setTimeout(() => {
                          void syncLivePreview(nextTree);
                        }, 200);
                      }}
                    />
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed p-8 text-center space-y-3 bg-muted/20 my-4">
                    <div className="size-10 rounded-full bg-muted mx-auto flex items-center justify-center text-muted-foreground">
                      <SlidersHorizontalIcon className="size-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-foreground">No block selected</p>
                      <p className="text-[11px] text-muted-foreground">
                        Select a block from the Layers tree to customize its content, colors, text, and styles.
                      </p>
                    </div>
                    <div className="flex gap-2 justify-center pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setActiveTab("layers")}
                        className="text-xs h-7"
                      >
                        Open Layers
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setActiveTab("elements")}
                        className="text-xs h-7"
                      >
                        Add Block
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: SETTINGS (Page Details & SEO) */}
            {activeTab === "settings" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                    Page Details
                  </h2>
                  <FieldGroup className="space-y-3">
                    <Field data-invalid={fieldError("title") ? true : undefined}>
                      <FieldLabel htmlFor="elementor-page-title" className="text-xs">Page Title</FieldLabel>
                      <Input
                        id="elementor-page-title"
                        value={title}
                        maxLength={200}
                        disabled={readOnly}
                        onChange={(e) => setTitle(e.target.value)}
                        className="h-8 text-xs"
                      />
                      <FieldError>{fieldError("title")}</FieldError>
                    </Field>

                    <Field data-invalid={fieldError("handle") ? true : undefined}>
                      <FieldLabel htmlFor="elementor-page-handle" className="text-xs">URL Handle</FieldLabel>
                      <Input
                        id="elementor-page-handle"
                        value={handle}
                        maxLength={120}
                        className="font-mono h-8 text-xs"
                        disabled={readOnly}
                        onChange={(e) => setHandle(e.target.value.trim())}
                      />
                      <FieldDescription className="text-[11px]">
                        {page.kind === "PAGE"
                          ? `/pages/${handle}`
                          : "Referenced by global section blocks"}
                      </FieldDescription>
                      <FieldError>{fieldError("handle")}</FieldError>
                    </Field>
                  </FieldGroup>
                </div>

                {page.kind === "PAGE" && (
                  <div className="space-y-4 pt-4 border-t">
                    <div className="space-y-1">
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Search Engine Listing (SERP)
                      </h2>
                      <p className="text-[11px] text-muted-foreground">
                        Preview how your page looks when shared or indexed by Google.
                      </p>
                    </div>

                    {/* Google SERP Preview Card */}
                    <div className="rounded-lg border bg-muted/20 p-3 space-y-1 text-left">
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground truncate">
                        <span className="font-semibold text-foreground/80">Premium EC</span>
                        <span>›</span>
                        <span>pages</span>
                        <span>›</span>
                        <span className="font-mono text-foreground/70">{handle || "page-handle"}</span>
                      </div>
                      <div className="text-sm font-medium text-blue-600 dark:text-blue-400 truncate hover:underline cursor-pointer">
                        {seo.title || title || "Untitled Page"}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {seo.description || "Add a meta description below to customize the snippet shown in search engine results."}
                      </p>
                    </div>

                    <FieldGroup className="space-y-3">
                      <Field data-invalid={fieldError("seo") ? true : undefined}>
                        <FieldLabel htmlFor="elementor-seo-title" className="text-xs">Search Title</FieldLabel>
                        <Input
                          id="elementor-seo-title"
                          value={seo.title ?? ""}
                          maxLength={200}
                          placeholder={title}
                          disabled={readOnly}
                          onChange={(e) => setSeo({ ...seo, title: e.target.value })}
                          className="h-8 text-xs"
                        />
                        <FieldError>{fieldError("seo")}</FieldError>
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="elementor-seo-description" className="text-xs">Meta Description</FieldLabel>
                        <Textarea
                          id="elementor-seo-description"
                          rows={2}
                          maxLength={500}
                          value={seo.description ?? ""}
                          disabled={readOnly}
                          onChange={(e) => setSeo({ ...seo, description: e.target.value })}
                          className="text-xs"
                        />
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="elementor-seo-canonical" className="text-xs">Canonical URL</FieldLabel>
                        <Input
                          id="elementor-seo-canonical"
                          value={seo.canonical ?? ""}
                          disabled={readOnly}
                          onChange={(e) => setSeo({ ...seo, canonical: e.target.value })}
                          className="h-8 text-xs"
                        />
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="elementor-seo-og" className="text-xs">Share Image (OG URL)</FieldLabel>
                        <Input
                          id="elementor-seo-og"
                          value={seo.ogImage ?? ""}
                          disabled={readOnly}
                          onChange={(e) => setSeo({ ...seo, ogImage: e.target.value })}
                          className="h-8 text-xs"
                        />
                      </Field>

                      <Field orientation="horizontal" className="pt-1">
                        <Switch
                          id="elementor-seo-noindex"
                          checked={!!seo.noindex}
                          disabled={readOnly}
                          onCheckedChange={(on) => setSeo({ ...seo, noindex: on })}
                        />
                        <FieldLabel htmlFor="elementor-seo-noindex" className="text-xs">
                          Hide from search engines (noindex)
                        </FieldLabel>
                      </Field>
                    </FieldGroup>
                  </div>
                )}

                {/* Versions & History */}
                <div className="pt-4 border-t space-y-3">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Version History & Revisions
                  </h2>
                  <VersionsCard page={page} canWrite={canWrite && lockedTypes.length === 0} dirty={dirty} />
                </div>
              </div>
            )}
          </div>

          {/* Panel Bottom Footer (Elementor Style) */}
          <div className="h-11 shrink-0 border-t bg-muted/40 px-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              {isAutoSaving ? (
                <span className="flex items-center gap-1.5 text-primary font-medium">
                  <Loader2Icon className="size-3.5 animate-spin" />
                  <span>Syncing preview…</span>
                </span>
              ) : dirty ? (
                <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
                  <span className="size-2 rounded-full bg-amber-500 animate-pulse" />
                  <span>Unsaved changes</span>
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2Icon className="size-3.5" />
                  <span>All changes saved</span>
                </span>
              )}
            </div>

            {!readOnly && (
              <Button
                size="sm"
                variant={dirty ? "default" : "outline"}
                disabled={busy || !dirty}
                onClick={() => void saveDraft()}
                className="h-7 text-xs font-medium px-2.5"
              >
                {save.isLoading || isAutoSaving ? "Saving…" : "Save draft"}
              </Button>
            )}
          </div>
        </aside>

        {/* RIGHT LIVE CANVAS PREVIEW (Elementor Viewport Canvas) */}
        <main
          className="flex-1 h-full bg-neutral-100/90 dark:bg-neutral-900/90 flex flex-col min-w-0 overflow-hidden relative"
          aria-label="Live Storefront Preview Canvas"
        >
          {/* Canvas Sub-bar */}
          <div className="h-9 shrink-0 border-b bg-background/70 backdrop-blur px-4 flex items-center justify-between text-xs text-muted-foreground z-10">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-medium text-foreground">
                {DEVICES.find((d) => d.id === device)?.hint}
              </span>
              <span className="text-muted-foreground/30">|</span>
              {page.kind === "PAGE" ? (
                previewToken ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                    <span className="size-1.5 rounded-full bg-emerald-700 dark:bg-emerald-400 animate-pulse" />
                    <span>{isAutoSaving ? "Syncing preview…" : "Live Preview Connected"}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Loader2Icon className="size-3 animate-spin text-primary" />
                    <span>Connecting preview…</span>
                  </span>
                )
              ) : (
                <span className="text-[11px] text-muted-foreground">Global Section Block</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {dirty && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void saveDraft()}
                  disabled={busy}
                  className="h-6 px-2 text-[11px] text-primary hover:text-primary gap-1"
                >
                  <RefreshCwIcon className="size-3" /> Save & update preview
                </Button>
              )}
            </div>
          </div>

          {/* Conflict Banner */}
          {conflict && (
            <div className="p-3 bg-destructive/15 border-b border-destructive/20 text-destructive text-xs flex items-center justify-between z-20">
              <div className="flex items-center gap-2">
                <RotateCcwIcon className="size-4 animate-spin" />
                <span>Someone else updated this page. Your changes cannot overwrite theirs.</span>
              </div>
              <Button size="sm" variant="outline" onClick={reload} className="h-7 text-xs bg-background">
                Reload latest
              </Button>
            </div>
          )}

          {/* Canvas Center Area with Responsive Frame */}
          <div className="flex-1 overflow-auto p-2 sm:p-4 lg:p-6 flex items-center justify-center relative">
            {page.kind === "PAGE" && previewUrl ? (
              <div
                className={cn(
                  "relative transition-all duration-300 ease-in-out bg-background flex flex-col",
                  device === "desktop" && "w-full h-full rounded-md border shadow-xs overflow-hidden",
                  device === "tablet" &&
                    "w-[820px] max-w-full h-[96%] rounded-2xl border-4 border-neutral-300 dark:border-neutral-800 shadow-2xl overflow-hidden my-auto",
                  device === "phone" &&
                    "w-[390px] max-w-full h-[844px] max-h-[92%] rounded-[3rem] border-[10px] border-neutral-800 dark:border-neutral-700 shadow-2xl overflow-hidden my-auto relative",
                )}
              >
                {/* Smartphone Dynamic Island Notch Mockup */}
                {device === "phone" && (
                  <>
                    <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-24 h-4 bg-neutral-900 rounded-full z-30 pointer-events-none" />
                    <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-28 h-1 bg-neutral-900/40 rounded-full z-30 pointer-events-none" />
                  </>
                )}

                {/* Frame Loading Overlay */}
                {frameLoading && (
                  <div className="absolute inset-0 z-20 bg-background/80 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground pointer-events-none transition-opacity">
                    <Loader2Icon className="size-6 animate-spin text-primary" />
                    <span>Loading storefront preview…</span>
                  </div>
                )}

                <iframe
                  ref={iframeRef}
                  key={`${previewKey}:${previewUrl}`}
                  src={previewUrl}
                  title={`${title}: live draft preview`}
                  onLoad={() => {
                    setFrameLoading(false);
                    syncSelectionToPreview(selectedId);
                  }}
                  className="w-full h-full border-0 bg-background"
                />
              </div>
            ) : page.kind === "SECTION" ? (
              <div className="max-w-md p-8 rounded-2xl border bg-card text-center space-y-4 shadow-sm">
                <div className="size-12 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center">
                  <GlobeIcon className="size-6" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-semibold text-sm text-foreground">Global Section</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    This is a reusable global section referenced across other CMS pages via the{" "}
                    <code className="bg-muted px-1 py-0.5 rounded text-[11px] font-mono">{handle}</code> handle.
                  </p>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Use the left Elements and Edit panels to customize its child blocks, or preview pages that reference it.
                </p>
              </div>
            ) : (
              <div className="p-8 text-center space-y-3 text-muted-foreground">
                <Loader2Icon className="size-6 animate-spin mx-auto text-primary" />
                <p className="text-xs">Preparing preview environment…</p>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Screen-reader announcement */}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      {/* Optional fallback dialog */}
      <BlockLibraryDialog
        open={libraryDialogOpen}
        onOpenChange={setLibraryDialogOpen}
        defs={allowedDefs}
        intoContainer={!!libraryParentId}
        onPick={(def) => addBlock(def, libraryParentId)}
        shortcuts={layouts}
      />
    </div>
  );
}

function collectTypes(tree: Block[]): string[] {
  return tree.flatMap((b) => [b.type, ...collectTypes(b.children ?? [])]);
}

// Take the page offline (back to draft), archive it, or restore an archived page as a draft.
function StatusActions({
  page,
  disabled,
  onStatus,
}: {
  page: AdminPage;
  disabled: boolean;
  onStatus: (status: "DRAFT" | "ARCHIVED", message: string) => Promise<unknown>;
}) {
  const router = useRouter();
  return (
    <>
      {page.status === "ACTIVE" && (
        <ConfirmDialog
          trigger={
            <Button size="sm" variant="outline" disabled={disabled} className="h-8 text-xs">
              <EyeOffIcon className="size-3.5" /> <span className="hidden sm:inline">Unpublish</span>
            </Button>
          }
          title={`Unpublish ${page.title}?`}
          description={
            page.kind === "PAGE"
              ? "The page disappears from the storefront. The draft and its versions are kept, so you can publish it again."
              : "The section stops showing on pages that use it. You can publish it again later."
          }
          confirmLabel="Unpublish"
          onConfirm={() => onStatus("DRAFT", `${page.title} is offline`)}
        />
      )}
      {page.status === "ARCHIVED" ? (
        <Button
          size="sm"
          variant="outline"
          disabled={disabled}
          onClick={() => void onStatus("DRAFT", `${page.title} restored as a draft`)}
          className="h-8 text-xs"
        >
          Restore as draft
        </Button>
      ) : (
        <ConfirmDialog
          trigger={
            <Button size="sm" variant="ghost" disabled={disabled} className="h-8 text-xs">
              <ArchiveIcon className="size-3.5" /> <span className="hidden sm:inline">Archive</span>
            </Button>
          }
          title={`Archive ${page.title}?`}
          description="It goes offline and any scheduled publish is cancelled. Versions are kept and you can restore it as a draft later."
          confirmLabel="Archive"
          destructive
          onConfirm={() => onStatus("ARCHIVED", `${page.title} archived`)}
        />
      )}
      <DeletePageDialog
        page={page}
        onDeleted={() => router.replace("/admin/pages")}
        trigger={
          <Button size="sm" variant="ghost" className="h-8 text-xs text-destructive hover:text-destructive" disabled={disabled}>
            <Trash2Icon className="size-3.5" /> <span className="hidden sm:inline">Delete</span>
          </Button>
        }
      />
    </>
  );
}
