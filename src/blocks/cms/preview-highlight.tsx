"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const HIGHLIGHT_ATTR = "data-cms-preview-selected";

function clearHighlight() {
  document.querySelectorAll<HTMLElement>(`[${HIGHLIGHT_ATTR}]`).forEach((el) => {
    el.removeAttribute(HIGHLIGHT_ATTR);
    el.style.outline = "";
    el.style.outlineOffset = "";
    el.style.boxShadow = "";
    el.style.borderRadius = "";
  });
}

function applyHighlight(blockId: string | null) {
  clearHighlight();
  if (!blockId) return;
  const target = document.querySelector<HTMLElement>(`[data-cms-block-id="${CSS.escape(blockId)}"]`);
  if (!target) return;
  target.setAttribute(HIGHLIGHT_ATTR, "true");
  target.style.outline = "2px solid #2563eb";
  target.style.outlineOffset = "2px";
  target.style.boxShadow = "0 0 0 4px rgba(37, 99, 235, 0.16)";
  target.style.borderRadius = "6px";
  target.scrollIntoView({ behavior: "smooth", block: "center" });
}

// Listens for block selection messages from the admin page-editor iframe parent
// and highlights + scrolls to the selected block in the live draft preview.
export function PreviewBlockHighlight() {
  const router = useRouter();
  const selectedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || window.self === window.top) return;

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; blockId?: string | null } | null;
      if (data?.type === "cms:select-block") {
        selectedIdRef.current = data.blockId ?? null;
        applyHighlight(selectedIdRef.current);
      } else if (data?.type === "cms:refresh-preview") {
        router.refresh();
        // Re-apply highlight once the refreshed RSC payload commits
        setTimeout(() => applyHighlight(selectedIdRef.current), 120);
      }
    };

    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "cms:preview-ready" }, window.location.origin);

    return () => {
      window.removeEventListener("message", onMessage);
      clearHighlight();
    };
  }, [router]);

  return null;
}
