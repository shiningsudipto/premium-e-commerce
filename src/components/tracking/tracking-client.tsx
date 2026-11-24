"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

// Custom code from Settings → Tracking. HTML set with innerHTML never runs its <script> tags, so
// each element is rebuilt: scripts as new <script> elements (they then run, in order), everything
// else (meta, link, noscript, style…) as copies. Added once per page load, then left in place.
const injected = new Set<string>();

export function CustomCode({ html, target }: { html: string; target: "head" | "body" }) {
  useEffect(() => {
    const id = `${target}:${html}`;
    if (injected.has(id)) return;
    injected.add(id);
    const template = document.createElement("template");
    template.innerHTML = html;
    const parent = target === "head" ? document.head : document.body;
    for (const node of Array.from(template.content.childNodes)) {
      if (node instanceof HTMLScriptElement) {
        const script = document.createElement("script");
        for (const attr of Array.from(node.attributes)) script.setAttribute(attr.name, attr.value);
        // keep the order they were written in (an inline script may need the library above it)
        if (node.src && !node.hasAttribute("async")) script.async = false;
        script.text = node.text;
        script.dataset.customCode = target;
        parent.appendChild(script);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const copy = document.importNode(node, true) as Element;
        copy.setAttribute("data-custom-code", target);
        parent.appendChild(copy);
      }
    }
  }, [html, target]);
  return null;
}

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

// Meta Pixel counts the first page in its snippet; later pages in this single-page app are
// reported here when the URL changes.
export function PixelPageViews() {
  const pathname = usePathname();
  const search = useSearchParams();
  const first = useRef(true);
  const url = `${pathname}?${search.toString()}`;
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.fbq?.("track", "PageView");
  }, [url]);
  return null;
}
