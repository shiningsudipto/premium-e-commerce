"use client";

import { EditorContent, useEditor, useEditorState, type Editor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extensions";
import { useEffect, useRef, useState } from "react";
import {
  BoldIcon,
  Heading2Icon,
  Heading3Icon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  MinusIcon,
  QuoteIcon,
  Redo2Icon,
  UnderlineIcon,
  Undo2Icon,
  UnlinkIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Rich text for descriptions (Tiptap). It edits the same ProseMirror JSON the storefront's
// RichText renders, and offers only what that renderer shows: paragraphs, H2/H3, bullet and
// numbered lists, quotes, dividers, bold, italic, underline and links. Older plain-text values
// open as paragraphs. An empty editor reports null.

export type RichDoc = JSONContent;

// a plain string (blank lines between paragraphs) becomes a document
export function toDoc(value: unknown): RichDoc | undefined {
  if (value && typeof value === "object" && (value as RichDoc).type === "doc") return value as RichDoc;
  if (typeof value === "string" && value.trim()) {
    return {
      type: "doc",
      content: value
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => ({ type: "paragraph", content: [{ type: "text", text: p }] })),
    };
  }
  return undefined;
}

const SAFE_HREF = /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i;

function ToolButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      size="icon-sm"
      variant="ghost"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      // keep the selection in the editor
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn("size-7", active && "bg-accent text-accent-foreground")}
    >
      {children}
    </Button>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      href: (e.getAttributes("link").href as string | undefined) ?? "",
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const [linking, setLinking] = useState(false);
  const [href, setHref] = useState("");
  const chain = () => editor.chain().focus();

  const applyLink = () => {
    const url = href.trim();
    if (!url) chain().extendMarkRange("link").unsetLink().run();
    else if (SAFE_HREF.test(url)) chain().extendMarkRange("link").setLink({ href: url }).run();
    setLinking(false);
  };

  return (
    <div
      className="flex flex-wrap items-center gap-0.5 border-b bg-muted/40 px-1.5 py-1"
      role="toolbar"
      aria-label="Formatting"
    >
      <ToolButton label="Bold" active={state.bold} onClick={() => chain().toggleBold().run()}>
        <BoldIcon />
      </ToolButton>
      <ToolButton label="Italic" active={state.italic} onClick={() => chain().toggleItalic().run()}>
        <ItalicIcon />
      </ToolButton>
      <ToolButton label="Underline" active={state.underline} onClick={() => chain().toggleUnderline().run()}>
        <UnderlineIcon />
      </ToolButton>
      <span className="mx-1 h-5 w-px bg-border" aria-hidden />
      <ToolButton label="Heading" active={state.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()}>
        <Heading2Icon />
      </ToolButton>
      <ToolButton label="Subheading" active={state.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()}>
        <Heading3Icon />
      </ToolButton>
      <ToolButton label="Bulleted list" active={state.bullet} onClick={() => chain().toggleBulletList().run()}>
        <ListIcon />
      </ToolButton>
      <ToolButton label="Numbered list" active={state.ordered} onClick={() => chain().toggleOrderedList().run()}>
        <ListOrderedIcon />
      </ToolButton>
      <ToolButton label="Quote" active={state.quote} onClick={() => chain().toggleBlockquote().run()}>
        <QuoteIcon />
      </ToolButton>
      <ToolButton label="Divider" onClick={() => chain().setHorizontalRule().run()}>
        <MinusIcon />
      </ToolButton>
      <span className="mx-1 h-5 w-px bg-border" aria-hidden />
      <ToolButton
        label={state.link ? "Edit link" : "Add link"}
        active={state.link || linking}
        onClick={() => {
          setHref(state.href);
          setLinking((v) => !v);
        }}
      >
        <LinkIcon />
      </ToolButton>
      {state.link && (
        <ToolButton label="Remove link" onClick={() => chain().extendMarkRange("link").unsetLink().run()}>
          <UnlinkIcon />
        </ToolButton>
      )}
      <span className="ml-auto flex gap-0.5">
        <ToolButton label="Undo" disabled={!state.canUndo} onClick={() => chain().undo().run()}>
          <Undo2Icon />
        </ToolButton>
        <ToolButton label="Redo" disabled={!state.canRedo} onClick={() => chain().redo().run()}>
          <Redo2Icon />
        </ToolButton>
      </span>
      {linking && (
        <div className="flex w-full items-center gap-2 px-1 pt-1 pb-0.5">
          <Input
            autoFocus
            aria-label="Link address"
            placeholder="/pages/care-guide or https://…"
            value={href}
            className="h-7 font-mono text-xs"
            aria-invalid={href.trim() !== "" && !SAFE_HREF.test(href.trim())}
            onChange={(e) => setHref(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              } else if (e.key === "Escape") {
                e.preventDefault();
                setLinking(false);
                editor.commands.focus();
              }
            }}
          />
          <Button type="button" size="sm" className="h-7" onClick={applyLink}>
            {href.trim() ? "Apply" : "Remove"}
          </Button>
        </div>
      )}
    </div>
  );
}

export function RichTextEditor({
  value,
  onChange,
  placeholder,
  disabled,
  id,
  "aria-label": ariaLabel,
  className,
}: {
  value: unknown;
  onChange: (doc: RichDoc | null) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  className?: string;
}) {
  // what the editor last reported, so changes coming from outside (AI suggestion, reset) can be
  // told apart from the editor's own typing
  const lastEmitted = useRef<string>(JSON.stringify(toDoc(value) ?? null));
  const editor = useEditor({
    // rendered on the client only (avoids a hydration mismatch)
    immediatelyRender: false,
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        strike: false,
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          protocols: ["http", "https", "mailto", "tel"],
        },
      }),
      Placeholder.configure({ placeholder: placeholder ?? "" }),
    ],
    content: toDoc(value) ?? "",
    editorProps: {
      attributes: {
        class: "rte__content",
        ...(id ? { id } : {}),
        ...(ariaLabel ? { "aria-label": ariaLabel } : {}),
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onUpdate: ({ editor: e }) => {
      const doc = e.isEmpty ? null : e.getJSON();
      lastEmitted.current = JSON.stringify(doc);
      onChange(doc);
    },
  });

  useEffect(() => {
    if (!editor) return;
    const incoming = toDoc(value) ?? null;
    if (JSON.stringify(incoming) === lastEmitted.current) return;
    lastEmitted.current = JSON.stringify(incoming);
    editor.commands.setContent(incoming ?? "", { emitUpdate: false });
  }, [editor, value]);

  useEffect(() => {
    editor?.setEditable(!disabled);
  }, [editor, disabled]);

  return (
    <div
      className={cn(
        "rte overflow-hidden rounded-md border border-input bg-card shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
        disabled && "opacity-60",
        className,
      )}
    >
      {editor && !disabled && <Toolbar editor={editor} />}
      {editor ? <EditorContent editor={editor} /> : <div className="rte__content text-muted-foreground">…</div>}
    </div>
  );
}
