"use client";

import { EditorContent, Extension, Mark, Node, mergeAttributes, useEditor, useEditorState, type Editor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extensions";
import { useEffect, useRef, useState } from "react";
import {
  AlignCenterIcon,
  AlignJustifyIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
  Heading2Icon,
  Heading3Icon,
  ImageIcon,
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
  UploadIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { notifyError } from "../lib/notify";
import { MediaLibraryDialog } from "./media-library-dialog";
import { usePostV1AdminMediaUploadMutation, type PostV1AdminMediaUploadApiArg } from "../store/api.generated";

// Rich text for descriptions (Tiptap). It edits the same ProseMirror JSON the storefront's
// RichText renders, and offers only what that renderer shows: paragraphs, H2/H3, bullet and
// numbered lists, quotes, dividers, bold, italic, underline and links. Older plain-text values
// open as paragraphs. An empty editor reports null.

export type RichDoc = JSONContent;

// a plain string (blank lines between paragraphs) becomes a document
export function toDoc(value: unknown): RichDoc | undefined {
  if (value && typeof value === "object") {
    const obj = value as RichDoc;
    if (obj.type === "doc") return obj;
    if (obj.type === "text" && typeof obj.text === "string" && obj.text.trim()) {
      return toDoc(obj.text);
    }
  }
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
const SAFE_IMG_SRC = /^(https?:\/\/|\/(?!\/))/i;

type TextAlign = "left" | "center" | "right" | "justify";
type ImageAlign = "left" | "center" | "right";
type ImageWidth = "full" | "lg" | "md" | "sm";

const FONT_SIZES = [
  { value: "", label: "Size" },
  { value: "12px", label: "12px" },
  { value: "14px", label: "14px" },
  { value: "16px", label: "16px" },
  { value: "18px", label: "18px" },
  { value: "20px", label: "20px" },
  { value: "24px", label: "24px" },
  { value: "30px", label: "30px" },
  { value: "36px", label: "36px" },
  { value: "44px", label: "44px" },
];

const TEXT_COLORS = [
  { value: "", label: "Default" },
  { value: "#1f1a17", label: "Charcoal" },
  { value: "#6b625c", label: "Muted" },
  { value: "#4d0f28", label: "Burgundy" },
  { value: "#0d4f44", label: "Forest" },
  { value: "#2563eb", label: "Blue" },
  { value: "#b45309", label: "Amber" },
  { value: "#ffffff", label: "White" },
];

const IMAGE_WIDTH_CSS: Record<ImageWidth, string> = {
  full: "100%",
  lg: "75%",
  md: "50%",
  sm: "33%",
};

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    textAlign: {
      setTextAlign: (align: TextAlign) => ReturnType;
      unsetTextAlign: () => ReturnType;
    };
    editorImage: {
      setImage: (attrs: { src: string; alt?: string; align?: ImageAlign; width?: ImageWidth }) => ReturnType;
      updateImageAttrs: (attrs: { align?: ImageAlign; width?: ImageWidth; alt?: string }) => ReturnType;
    };
    textStyle: {
      setTextStyle: (attrs: { color?: string | null; fontSize?: string | null }) => ReturnType;
      unsetTextStyle: () => ReturnType;
    };
  }
}

const TextStyleMark = Mark.create({
  name: "textStyle",
  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (el) => el.style.color || null,
        renderHTML: (attrs) => (attrs.color ? { style: `color: ${attrs.color}` } : {}),
      },
      fontSize: {
        default: null,
        parseHTML: (el) => el.style.fontSize || null,
        renderHTML: (attrs) => (attrs.fontSize ? { style: `font-size: ${attrs.fontSize}` } : {}),
      },
    };
  },
  parseHTML() {
    return [{ tag: "span[style]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },
  addCommands() {
    return {
      setTextStyle:
        (attrs) =>
        ({ chain }) => {
          const current = (this.editor.getAttributes(this.name) ?? {}) as { color?: string | null; fontSize?: string | null };
          const next = {
            color: attrs.color !== undefined ? attrs.color : (current.color ?? null),
            fontSize: attrs.fontSize !== undefined ? attrs.fontSize : (current.fontSize ?? null),
          };
          if (!next.color && !next.fontSize) return chain().unsetMark(this.name).run();
          return chain().setMark(this.name, next).run();
        },
      unsetTextStyle:
        () =>
        ({ commands }) =>
          commands.unsetMark(this.name),
    };
  },
});

const TextAlignExtension = Extension.create({
  name: "textAlign",
  addGlobalAttributes() {
    return [
      {
        types: ["heading", "paragraph"],
        attributes: {
          textAlign: {
            default: "left",
            parseHTML: (el) => (el.style.textAlign as TextAlign) || "left",
            renderHTML: (attrs) => (attrs.textAlign && attrs.textAlign !== "left" ? { style: `text-align: ${attrs.textAlign}` } : {}),
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setTextAlign:
        (align: TextAlign) =>
        ({ commands }) =>
          ["paragraph", "heading"].every((t) => commands.updateAttributes(t, { textAlign: align })),
      unsetTextAlign:
        () =>
        ({ commands }) =>
          ["paragraph", "heading"].every((t) => commands.resetAttributes(t, "textAlign")),
    };
  },
});

const ImageNode = Node.create({
  name: "image",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: "" },
      alt: { default: "" },
      align: { default: "center" as ImageAlign },
      width: { default: "full" as ImageWidth },
    };
  },
  parseHTML() {
    return [{ tag: "img[src]" }];
  },
  renderHTML({ HTMLAttributes }) {
    const align = (HTMLAttributes.align as ImageAlign) || "center";
    const width = (HTMLAttributes.width as ImageWidth) || "full";
    const maxWidth = IMAGE_WIDTH_CSS[width] ?? "100%";
    const margin = align === "center" ? "0.75rem auto" : align === "right" ? "0.75rem 0 0.75rem auto" : "0.75rem auto 0.75rem 0";
    return [
      "figure",
      { style: `max-width: ${maxWidth}; margin: ${margin};` },
      [
        "img",
        mergeAttributes(
          { src: HTMLAttributes.src, alt: HTMLAttributes.alt ?? "" },
          { style: "width: 100%; height: auto; border-radius: 0.5rem; display: block;" },
        ),
      ],
    ];
  },
  addCommands() {
    return {
      setImage:
        (attrs) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs }),
      updateImageAttrs:
        (attrs) =>
        ({ commands }) =>
          commands.updateAttributes(this.name, attrs),
    };
  },
});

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
      align: (e.getAttributes("paragraph").textAlign || e.getAttributes("heading").textAlign || "left") as TextAlign,
      color: (e.getAttributes("textStyle").color as string | undefined) ?? "",
      fontSize: (e.getAttributes("textStyle").fontSize as string | undefined) ?? "",
      isImage: e.isActive("image"),
      imageAlign: (e.getAttributes("image").align as ImageAlign | undefined) ?? "center",
      imageWidth: (e.getAttributes("image").width as ImageWidth | undefined) ?? "full",
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const [linking, setLinking] = useState(false);
  const [href, setHref] = useState("");
  const [insertingImage, setInsertingImage] = useState(false);
  const [imgUrl, setImgUrl] = useState("");
  const [imgAlt, setImgAlt] = useState("");
  const [imgAlign, setImgAlign] = useState<ImageAlign>("center");
  const [imgWidth, setImgWidth] = useState<ImageWidth>("full");
  const imgFileInput = useRef<HTMLInputElement>(null);
  const [uploadMedia, uploadState] = usePostV1AdminMediaUploadMutation();
  const chain = () => editor.chain().focus();

  const applyTextStyle = (attrs: { color?: string | null; fontSize?: string | null }) => {
    const current = (editor.getAttributes("textStyle") ?? {}) as { color?: string | null; fontSize?: string | null };
    const next = {
      color: attrs.color !== undefined ? attrs.color : (current.color ?? null),
      fontSize: attrs.fontSize !== undefined ? attrs.fontSize : (current.fontSize ?? null),
    };
    if (!next.color && !next.fontSize) {
      chain().unsetMark("textStyle").run();
    } else {
      chain().setMark("textStyle", next).run();
    }
  };
  const applyLink = () => {
    const url = href.trim();
    if (!url) chain().extendMarkRange("link").unsetLink().run();
    else if (SAFE_HREF.test(url)) chain().extendMarkRange("link").setLink({ href: url }).run();
    setLinking(false);
  };

  const applyImage = (srcValue = imgUrl.trim()) => {
    if (!srcValue || !SAFE_IMG_SRC.test(srcValue)) return;
    chain().setImage({ src: srcValue, alt: imgAlt.trim(), align: imgAlign, width: imgWidth }).run();
    setInsertingImage(false);
    setImgUrl("");
    setImgAlt("");
  };

  async function handleImageFile(file: File) {
    try {
      const form = new FormData();
      form.append("file", file);
      const media = await uploadMedia({ body: form as unknown as PostV1AdminMediaUploadApiArg["body"] }).unwrap();
      applyImage(media.url);
    } catch (err) {
      notifyError(err);
    } finally {
      if (imgFileInput.current) imgFileInput.current.value = "";
    }
  }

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
      <select
        aria-label="Font size"
        title="Font size"
        value={state.fontSize}
        onChange={(e) => applyTextStyle({ fontSize: e.target.value || null })}
        className="mx-0.5 h-7 rounded border border-input bg-background px-1.5 text-xs"
      >
        {FONT_SIZES.map((s) => (
          <option key={s.label} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <label
        className="mx-0.5 inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-input bg-background px-1.5 text-xs"
        title="Text color"
      >
        <span
          className="size-3.5 rounded-sm border"
          style={{ backgroundColor: state.color || "currentColor" }}
          aria-hidden
        />
        <input
          type="color"
          aria-label="Text color"
          value={/^#[0-9a-f]{6}$/i.test(state.color) ? state.color : "#1f1a17"}
          onChange={(e) => applyTextStyle({ color: e.target.value })}
          className="sr-only"
        />
        <select
          aria-label="Color preset"
          value={TEXT_COLORS.some((c) => c.value === state.color) ? state.color : ""}
          onChange={(e) => applyTextStyle({ color: e.target.value || null })}
          className="bg-transparent text-xs outline-none"
        >
          {TEXT_COLORS.map((c) => (
            <option key={c.label} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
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
      <ToolButton label="Align left" active={state.align === "left"} onClick={() => chain().setTextAlign("left").run()}>
        <AlignLeftIcon />
      </ToolButton>
      <ToolButton label="Align center" active={state.align === "center"} onClick={() => chain().setTextAlign("center").run()}>
        <AlignCenterIcon />
      </ToolButton>
      <ToolButton label="Align right" active={state.align === "right"} onClick={() => chain().setTextAlign("right").run()}>
        <AlignRightIcon />
      </ToolButton>
      <ToolButton label="Justify" active={state.align === "justify"} onClick={() => chain().setTextAlign("justify").run()}>
        <AlignJustifyIcon />
      </ToolButton>
      <span className="mx-1 h-5 w-px bg-border" aria-hidden />
      <ToolButton
        label="Insert image"
        active={insertingImage || state.isImage}
        onClick={() => {
          setLinking(false);
          setInsertingImage((v) => !v);
        }}
      >
        <ImageIcon />
      </ToolButton>
      <ToolButton
        label={state.link ? "Edit link" : "Add link"}
        active={state.link || linking}
        onClick={() => {
          setInsertingImage(false);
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
      {state.isImage && (
        <div className="flex w-full flex-wrap items-center gap-1.5 border-t px-1 pt-1.5 pb-0.5 text-xs">
          <span className="text-muted-foreground mr-1">Image placement:</span>
          {(["left", "center", "right"] as ImageAlign[]).map((a) => (
            <Button
              key={a}
              type="button"
              size="sm"
              variant={state.imageAlign === a ? "default" : "outline"}
              className="h-6 px-2 text-xs capitalize"
              onClick={() => chain().updateImageAttrs({ align: a }).run()}
            >
              {a}
            </Button>
          ))}
          <span className="mx-1 h-4 w-px bg-border" aria-hidden />
          <span className="text-muted-foreground mr-1">Width:</span>
          {(["full", "lg", "md", "sm"] as ImageWidth[]).map((w) => (
            <Button
              key={w}
              type="button"
              size="sm"
              variant={state.imageWidth === w ? "default" : "outline"}
              className="h-6 px-2 text-xs"
              onClick={() => chain().updateImageAttrs({ width: w }).run()}
            >
              {IMAGE_WIDTH_CSS[w]}
            </Button>
          ))}
        </div>
      )}
      {insertingImage && (
        <div className="flex w-full flex-wrap items-center gap-2 border-t px-1 pt-1.5 pb-0.5">
          <input
            ref={imgFileInput}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleImageFile(file);
            }}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7"
            disabled={uploadState.isLoading}
            onClick={() => imgFileInput.current?.click()}
          >
            <UploadIcon className="size-3.5" />
            {uploadState.isLoading ? "Uploading…" : "Upload"}
          </Button>
          <MediaLibraryDialog
            onPick={(m) => {
              if (!imgAlt.trim() && m.alt) setImgAlt(m.alt);
              chain()
                .setImage({
                  src: m.url,
                  alt: imgAlt.trim() || m.alt || "",
                  align: imgAlign,
                  width: imgWidth,
                })
                .run();
              setInsertingImage(false);
              setImgUrl("");
              setImgAlt("");
            }}
            trigger={
              <Button type="button" size="sm" variant="outline" className="h-7">
                <ImageIcon className="size-3.5" /> Choose
              </Button>
            }
          />
          <Input
            aria-label="Image URL"
            placeholder="or paste https://… image URL"
            value={imgUrl}
            className="h-7 min-w-[12rem] flex-1 font-mono text-xs"
            onChange={(e) => setImgUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyImage();
              } else if (e.key === "Escape") {
                e.preventDefault();
                setInsertingImage(false);
                editor.commands.focus();
              }
            }}
          />
          <Input
            aria-label="Alt text"
            placeholder="Alt text (optional)"
            value={imgAlt}
            className="h-7 w-36 text-xs"
            onChange={(e) => setImgAlt(e.target.value)}
          />
          <select
            aria-label="Image alignment"
            value={imgAlign}
            onChange={(e) => setImgAlign(e.target.value as ImageAlign)}
            className="h-7 rounded-md border bg-background px-2 text-xs"
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
          <select
            aria-label="Image width"
            value={imgWidth}
            onChange={(e) => setImgWidth(e.target.value as ImageWidth)}
            className="h-7 rounded-md border bg-background px-2 text-xs"
          >
            <option value="full">100%</option>
            <option value="lg">75%</option>
            <option value="md">50%</option>
            <option value="sm">33%</option>
          </select>
          <Button
            type="button"
            size="sm"
            className="h-7"
            disabled={!imgUrl.trim() || !SAFE_IMG_SRC.test(imgUrl.trim())}
            onClick={() => applyImage()}
          >
            Insert
          </Button>
        </div>
      )}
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
      TextAlignExtension,
      TextStyleMark,
      ImageNode,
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
