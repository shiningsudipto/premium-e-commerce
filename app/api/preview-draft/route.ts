import { NextResponse, type NextRequest } from "next/server";
import type { CmsBlock } from "@/src/blocks/cms/blocks";
import { clearLivePreviewDraft, setLivePreviewDraft, type PreviewMediaEntry } from "@/src/lib/live-preview-drafts";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      token?: string;
      title?: string;
      blocks?: CmsBlock[];
      media?: Record<string, PreviewMediaEntry>;
    };
    if (!body?.token || typeof body.token !== "string" || !Array.isArray(body.blocks)) {
      return NextResponse.json({ error: "Invalid preview payload" }, { status: 400 });
    }
    setLivePreviewDraft(body.token, {
      title: typeof body.title === "string" ? body.title : "",
      blocks: body.blocks,
      ...(body.media && typeof body.media === "object" ? { media: body.media } : {}),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (token) clearLivePreviewDraft(token);
  return NextResponse.json({ ok: true });
}
