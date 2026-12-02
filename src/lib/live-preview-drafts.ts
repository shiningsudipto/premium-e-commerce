import type { CmsBlock } from "../blocks/cms/blocks";

type DraftEntry = {
  title: string;
  blocks: CmsBlock[];
  expiresAt: number;
};

const TTL_MS = 10 * 60 * 1000;

const globalStore = globalThis as typeof globalThis & {
  __livePreviewDrafts?: Map<string, DraftEntry>;
};

const drafts = (globalStore.__livePreviewDrafts ??= new Map<string, DraftEntry>());

function prune() {
  const now = Date.now();
  for (const [key, entry] of drafts.entries()) {
    if (entry.expiresAt <= now) drafts.delete(key);
  }
}

export function setLivePreviewDraft(token: string, data: { title: string; blocks: CmsBlock[] }) {
  prune();
  drafts.set(token, { ...data, expiresAt: Date.now() + TTL_MS });
}

export function getLivePreviewDraft(token: string): { title: string; blocks: CmsBlock[] } | null {
  prune();
  const entry = drafts.get(token);
  if (!entry || entry.expiresAt <= Date.now()) {
    drafts.delete(token);
    return null;
  }
  return { title: entry.title, blocks: entry.blocks };
}

export function clearLivePreviewDraft(token: string) {
  drafts.delete(token);
}
