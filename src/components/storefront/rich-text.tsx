import Link from "next/link";
import type { ReactNode } from "react";

// Renders the page builder's rich text: a plain string (paragraphs split on blank lines) or a
// ProseMirror-style JSON document. Only known node types become elements and nothing is
// injected as HTML, so merchant content can't run script. Links are limited to safe schemes.

type Mark = { type: string; attrs?: { href?: unknown; color?: unknown; fontSize?: unknown } };
export type RichNode = {
  type?: string;
  text?: string;
  marks?: Mark[];
  attrs?: Record<string, unknown>;
  content?: RichNode[];
};

const SAFE_HREF = /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i;
const SAFE_IMG_SRC = /^(https?:\/\/|\/(?!\/))/i;
const VALID_ALIGN = new Set(["left", "center", "right", "justify"]);
const IMAGE_WIDTH_CSS: Record<string, string> = {
  full: "100%",
  lg: "75%",
  md: "50%",
  sm: "33%",
};

const SAFE_COLOR = /^(#[0-9a-f]{3,8}|rgb\([^)]+\)|var\(--[a-z0-9-]+\))$/i;
const SAFE_FONT_SIZE = /^\d+(\.\d+)?(px|rem|em)$/;

function applyMarks(text: ReactNode, marks: Mark[] = [], key: string): ReactNode {
  return marks.reduce<ReactNode>((node, mark, i) => {
    const k = `${key}-${i}`;
    if (mark.type === "bold" || mark.type === "strong") return <strong key={k}>{node}</strong>;
    if (mark.type === "italic" || mark.type === "em") return <em key={k}>{node}</em>;
    if (mark.type === "underline") return <u key={k}>{node}</u>;
    if (mark.type === "textStyle") {
      const color = typeof mark.attrs?.color === "string" && SAFE_COLOR.test(mark.attrs.color.trim()) ? mark.attrs.color.trim() : undefined;
      const fontSize = typeof mark.attrs?.fontSize === "string" && SAFE_FONT_SIZE.test(mark.attrs.fontSize.trim()) ? mark.attrs.fontSize.trim() : undefined;
      if (color || fontSize) {
        return (
          <span key={k} style={{ ...(color ? { color } : {}), ...(fontSize ? { fontSize } : {}) }}>
            {node}
          </span>
        );
      }
    }
    if (mark.type === "link" && typeof mark.attrs?.href === "string" && SAFE_HREF.test(mark.attrs.href)) {
      const href = mark.attrs.href;
      return href.startsWith("/") ? (
        <Link key={k} href={href}>
          {node}
        </Link>
      ) : (
        <a key={k} href={href} rel="noopener noreferrer">
          {node}
        </a>
      );
    }
    return node;
  }, text);
}

function alignStyle(attrs?: Record<string, unknown>) {
  const align = typeof attrs?.textAlign === "string" && VALID_ALIGN.has(attrs.textAlign) ? attrs.textAlign : undefined;
  return align && align !== "left" ? { textAlign: align as "center" | "right" | "justify" } : undefined;
}

function renderNode(node: RichNode, key: string): ReactNode {
  const children = node.content?.map((child, i) => renderNode(child, `${key}-${i}`));
  switch (node.type) {
    case "text":
      return applyMarks(node.text ?? "", node.marks, key);
    case "paragraph":
      return (
        <p key={key} style={alignStyle(node.attrs)}>
          {children}
        </p>
      );
    case "heading": {
      const level = Number(node.attrs?.level);
      const style = alignStyle(node.attrs);
      // headings inside content start at h2: the page title is the h1
      return level >= 3 ? (
        <h3 key={key} style={style}>
          {children}
        </h3>
      ) : (
        <h2 key={key} style={style}>
          {children}
        </h2>
      );
    }
    case "image": {
      const src = typeof node.attrs?.src === "string" && SAFE_IMG_SRC.test(node.attrs.src) ? node.attrs.src : null;
      if (!src) return null;
      const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "";
      const align = typeof node.attrs?.align === "string" ? node.attrs.align : "center";
      const width = typeof node.attrs?.width === "string" ? (IMAGE_WIDTH_CSS[node.attrs.width] ?? "100%") : "100%";
      const margin = align === "center" ? "1rem auto" : align === "right" ? "1rem 0 1rem auto" : "1rem auto 1rem 0";
      return (
        <figure key={key} style={{ maxWidth: width, margin }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- media URL from storage or external */}
          <img src={src} alt={alt} style={{ width: "100%", height: "auto", borderRadius: "0.5rem", display: "block" }} />
        </figure>
      );
    }
    case "bulletList":
      return <ul key={key}>{children}</ul>;
    case "orderedList":
      return <ol key={key}>{children}</ol>;
    case "listItem":
      return <li key={key}>{children}</li>;
    case "blockquote":
      return <blockquote key={key}>{children}</blockquote>;
    case "hardBreak":
      return <br key={key} />;
    case "horizontalRule":
      return <hr key={key} className="rule" />;
    case "doc":
      return children;
    default:
      // unknown nodes keep their text but lose their formatting
      return children ?? null;
  }
}

export function isEmptyRichText(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  const node = value as RichNode;
  return !node.content?.length;
}

// The words only, for meta descriptions and structured data, cut at a word boundary.
export function plainText(value: unknown, max = 160): string {
  const walk = (node: RichNode): string =>
    node.text ?? (node.content ?? []).map(walk).join(node.type === "doc" ? " " : node.type === "paragraph" ? "" : " ");
  const text = (typeof value === "string" ? value : value && typeof value === "object" ? walk(value as RichNode) : "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > max * 0.6 ? cut.lastIndexOf(" ") : cut.length)}…`;
}

export function RichText({ value, className = "prose" }: { value: unknown; className?: string }) {
  if (isEmptyRichText(value)) return null;
  if (typeof value === "string") {
    return (
      <div className={className}>
        {value
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean)
          .map((p, i) => (
            <p key={i}>{p}</p>
          ))}
      </div>
    );
  }
  return <div className={className}>{renderNode(value as RichNode, "rt")}</div>;
}
