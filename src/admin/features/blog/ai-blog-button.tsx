"use client";

import { useState } from "react";
import { CheckIcon, Loader2Icon, RefreshCwIcon, SparklesIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { RichText } from "@/src/components/storefront/rich-text";
import { Dropdown } from "../../components/dropdown";
import { errorMessage } from "../../store/api-errors";
import { useGetV1AdminAiModelsQuery } from "../../store/api.generated";
import { useSuggestAdminBlogCopyMutation } from "./blog-api";

const AUTO = "auto";

function useRemembered(storageKey: string) {
  const [value, setValue] = useState<string>(() => {
    try {
      return typeof window === "undefined" ? "" : (localStorage.getItem(storageKey) ?? "");
    } catch {
      return "";
    }
  });
  const choose = (next: string) => {
    setValue(next);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // ignore storage errors
    }
  };
  return [value, choose] as const;
}

export type BlogSuggestion = {
  title: string;
  excerpt: string;
  content: unknown;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  imagesUsed: number;
};

type FieldKey = "title" | "excerpt" | "content" | "tags" | "seo";

export function AiBlogButton({
  input,
  onApply,
}: {
  input: {
    title: string;
    category?: string;
    tags?: string[];
    excerpt?: string;
    currentContent?: unknown;
    coverImageMediaId?: string | null;
  };
  onApply: (fields: Partial<Record<FieldKey, true>>, suggestion: BlogSuggestion) => void;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"write" | "refine">("write");
  const [tone, setTone] = useState<"editorial" | "storytelling" | "casual" | "guide">("editorial");
  const [notes, setNotes] = useState("");
  const [suggest, state] = useSuggestAdminBlogCopyMutation();
  const [result, setResult] = useState<BlogSuggestion | null>(null);
  const [used, setUsed] = useState<Partial<Record<FieldKey, true>>>({});

  const models = useGetV1AdminAiModelsQuery({});
  const [model, setModel] = useRemembered("admin.ai.model");
  const [keyChoice, setKeyChoice] = useRemembered("admin.ai.key");
  const modelList = models.data?.models ?? [];
  const keyList = models.data?.keys ?? [];
  const chosen = modelList.some((m) => m.id === model) ? model : (models.data?.defaultModel ?? "");
  const keyId = keyList.some((k) => k.id === keyChoice) ? keyChoice : AUTO;
  const tooShort = input.title.trim().length < 2;

  async function generate() {
    setUsed({});
    try {
      const res = await suggest({
        ...input,
        mode,
        tone,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        ...(chosen ? { model: chosen } : {}),
        ...(keyId !== AUTO ? { keyId } : {}),
      }).unwrap();
      setResult(res);
    } catch {
      // handled by state.error
    }
  }

  function apply(fields: Partial<Record<FieldKey, true>>) {
    if (!result) return;
    onApply(fields, result);
    setUsed((prev) => ({ ...prev, ...fields }));
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* which key (account) to use: shown once keys are added in Integrations */}
      {keyList.length > 0 && (
        <Dropdown
          size="sm"
          className="w-44"
          aria-label="AI key"
          value={keyId}
          items={[
            { value: AUTO, label: "Automatic", description: "Each key in turn; the next when one is out of quota" },
            ...keyList.map((k) => ({
              value: k.id,
              label: k.name,
              description: `••••${k.last4}${k.failing ? " · out of quota lately" : ""}`,
            })),
          ]}
          onChange={setKeyChoice}
          menuClassName="ui-dropdown__menu--tall"
        />
      )}
      <Dropdown
        size="sm"
        className="w-48"
        aria-label="AI model"
        placeholder={models.isLoading ? "Loading models…" : "Model"}
        loading={models.isLoading}
        value={chosen || null}
        items={[
          ...modelList.map((m) => ({
            value: m.id,
            label: m.name,
            description: m.id === models.data?.defaultModel ? `${m.id} · default` : m.id,
          })),
          ...(chosen && !modelList.some((m) => m.id === chosen) ? [{ value: chosen, label: chosen }] : []),
        ]}
        onChange={setModel}
        menuClassName="ui-dropdown__menu--tall"
      />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          render={
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={tooShort}
              title={tooShort ? "Enter a title first" : "Write or refine with AI"}
            >
              <SparklesIcon className="size-3.5" /> Write / Refine with AI
            </Button>
          }
        />
      <DialogContent className="sm:max-w-3xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Write or refine blog post with AI</DialogTitle>
          <DialogDescription>
            Uses Gemini with your title, category, current draft{input.coverImageMediaId ? ", and cover image" : ""}. Nothing changes until you apply it.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel>Mode</FieldLabel>
              <Dropdown
                value={mode}
                onChange={(v) => setMode(v as "write" | "refine")}
                items={[
                  { value: "write", label: "Write new draft" },
                  { value: "refine", label: "Refine & polish current draft" },
                ]}
              />
            </Field>
            <Field>
              <FieldLabel>Tone</FieldLabel>
              <Dropdown
                value={tone}
                onChange={(v) => setTone(v as "editorial" | "storytelling" | "casual" | "guide")}
                items={[
                  { value: "editorial", label: "Editorial" },
                  { value: "storytelling", label: "Storytelling" },
                  { value: "guide", label: "Guide / How-to" },
                  { value: "casual", label: "Casual & Friendly" },
                ]}
              />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="blog-ai-notes">Instructions / key points (optional)</FieldLabel>
            <Textarea
              id="blog-ai-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Focus on monsoon leather care, include 3 practical tips, mention our Dhaka workshop…"
            />
            <FieldDescription>Guide the structure, target audience, or points to emphasize.</FieldDescription>
          </Field>

          {state.error && (
            <Alert variant="destructive">
              <AlertDescription>{errorMessage(state.error)}</AlertDescription>
            </Alert>
          )}

          {result && (
            <div className="space-y-4 rounded-lg border bg-muted/20 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <span className="text-xs font-medium text-muted-foreground">
                  Suggested article{result.imagesUsed > 0 ? " · used cover image" : ""}
                </span>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => apply({ title: true, excerpt: true, content: true, tags: true, seo: true })}
                >
                  Apply all
                </Button>
              </div>

              <SuggestionBlock
                label="Title"
                applied={!!used.title}
                onApply={() => apply({ title: true })}
              >
                <p className="font-medium">{result.title}</p>
              </SuggestionBlock>

              <SuggestionBlock
                label="Excerpt"
                applied={!!used.excerpt}
                onApply={() => apply({ excerpt: true })}
              >
                <p className="text-sm text-muted-foreground">{result.excerpt}</p>
              </SuggestionBlock>

              <SuggestionBlock
                label="Article Body"
                applied={!!used.content}
                onApply={() => apply({ content: true })}
              >
                <div className="max-h-64 overflow-y-auto rounded-md border bg-background p-3 text-sm">
                  <RichText value={result.content} />
                </div>
              </SuggestionBlock>

              <SuggestionBlock
                label="Tags"
                applied={!!used.tags}
                onApply={() => apply({ tags: true })}
              >
                <p className="text-xs font-mono text-muted-foreground">{result.tags.join(", ")}</p>
              </SuggestionBlock>

              <SuggestionBlock
                label="SEO"
                applied={!!used.seo}
                onApply={() => apply({ seo: true })}
              >
                <div className="text-xs space-y-1">
                  <p className="font-medium text-foreground">{result.seoTitle}</p>
                  <p className="text-muted-foreground">{result.seoDescription}</p>
                </div>
              </SuggestionBlock>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Close
          </Button>
          <Button type="button" disabled={state.isLoading || tooShort} onClick={() => void generate()}>
            {state.isLoading ? (
              <>
                <Loader2Icon className="size-4 animate-spin" /> Generating…
              </>
            ) : result ? (
              <>
                <RefreshCwIcon className="size-4" /> Regenerate
              </>
            ) : (
              <>
                <SparklesIcon className="size-4" /> Generate
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </div>
  );
}

function SuggestionBlock({
  label,
  applied,
  onApply,
  children,
}: {
  label: string;
  applied: boolean;
  onApply: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
        <Button type="button" size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={onApply}>
          {applied ? (
            <>
              <CheckIcon className="size-3.5 text-emerald-600" /> Applied
            </>
          ) : (
            `Use ${label.toLowerCase()}`
          )}
        </Button>
      </div>
      {children}
    </div>
  );
}
