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
import {
  useGetV1AdminAiModelsQuery,
  usePostV1AdminProductsAiSuggestMutation,
  type PostV1AdminProductsAiSuggestApiArg,
  type PostV1AdminProductsAiSuggestApiResponse,
} from "../../store/api.generated";

// "Suggest with AI" in the product editor. Sends what's in the form so far (title, tags, vendor,
// categories, options, current description) plus the first two photos to the API, which asks
// Gemini for a title, description and search snippet. Nothing changes until staff pick what to
// use; the product is saved with the form as usual.

export type CopyInput = Omit<PostV1AdminProductsAiSuggestApiArg["body"], "notes" | "model" | "keyId">;
const AUTO = "auto";

// A choice remembered in this browser (the model, the key). Empty when nothing was chosen yet.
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
      // private window: the choice lasts for this page only
    }
  };
  return [value, choose] as const;
}
export type CopySuggestion = PostV1AdminProductsAiSuggestApiResponse;
type Field = "title" | "description" | "seo";

export function AiCopyButton({
  input,
  hasPhotos,
  onApply,
}: {
  input: CopyInput;
  hasPhotos: boolean;
  onApply: (fields: Partial<Record<Field, true>>, suggestion: CopySuggestion) => void;
}) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [suggest, state] = usePostV1AdminProductsAiSuggestMutation();
  const [result, setResult] = useState<CopySuggestion | null>(null);
  const [used, setUsed] = useState<Partial<Record<Field, true>>>({});
  const tooShort = input.title.trim().length < 2;
  const models = useGetV1AdminAiModelsQuery({});
  const [model, setModel] = useRemembered("admin.ai.model");
  const [keyChoice, setKeyChoice] = useRemembered("admin.ai.key");
  const modelList = models.data?.models ?? [];
  const keyList = models.data?.keys ?? [];
  // a remembered model that's no longer offered falls back to the default
  const chosen = modelList.some((m) => m.id === model) ? model : (models.data?.defaultModel ?? "");
  // a remembered key that was removed falls back to Automatic
  const keyId = keyList.some((k) => k.id === keyChoice) ? keyChoice : AUTO;

  async function generate() {
    setUsed({});
    try {
      setResult(
        await suggest({
          body: {
            ...input,
            ...(notes.trim() ? { notes: notes.trim() } : {}),
            ...(chosen ? { model: chosen } : {}),
            ...(keyId !== AUTO ? { keyId } : {}),
          },
        }).unwrap(),
      );
    } catch {
      setResult(null);
    }
  }
  const apply = (fields: Partial<Record<Field, true>>) => {
    if (!result) return;
    onApply(fields, result);
    setUsed((u) => ({ ...u, ...fields }));
  };
  const applyButton = (field: Field) => (
    <Button
      type="button"
      size="sm"
      variant={used[field] ? "ghost" : "outline"}
      className="h-7"
      onClick={() => apply({ [field]: true })}
    >
      {used[field] ? (
        <>
          <CheckIcon /> Used
        </>
      ) : (
        "Use"
      )}
    </Button>
  );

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
          // the default when the list couldn't load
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
              title={tooShort ? "Enter a title first" : undefined}
            >
              <SparklesIcon /> Suggest with AI
            </Button>
          }
        />
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Suggest title and description</DialogTitle>
            <DialogDescription>
              Uses the title, vendor, tags, categories and options you&apos;ve entered
              {hasPhotos ? ", and the first two photos," : ""} to write search-friendly copy. Review it before saving;
              the AI only knows what you tell it.
            </DialogDescription>
          </DialogHeader>

          <Field>
            <FieldLabel htmlFor="ai-notes">Facts to include (optional)</FieldLabel>
            <Textarea
              id="ai-notes"
              rows={2}
              maxLength={1000}
              value={notes}
              placeholder="e.g. Full-grain cow leather, hand-stitched in Dhaka, holds 6 cards, 11 × 8 cm"
              onChange={(e) => setNotes(e.target.value)}
            />
            <FieldDescription>Materials, sizes, origin, care: anything true the copy should mention.</FieldDescription>
          </Field>

          {state.isError && (
            <Alert variant="destructive">
              <AlertDescription>{errorMessage(state.error)}</AlertDescription>
            </Alert>
          )}

          {state.isLoading && (
            <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground" role="status">
              <Loader2Icon className="size-4 animate-spin" /> Writing… this can take up to half a minute.
            </p>
          )}

          {result && !state.isLoading && (
            <div className="space-y-3" aria-live="polite">
              <p className="text-xs text-muted-foreground">
                {result.imagesUsed
                  ? `Based on your details and ${result.imagesUsed} photo${result.imagesUsed === 1 ? "" : "s"}.`
                  : "Based on your details (no photos were available)."}
              </p>
              <Suggestion label="Title" action={applyButton("title")}>
                <p className="font-medium">{result.title}</p>
              </Suggestion>
              <Suggestion label="Description" action={applyButton("description")}>
                <RichText value={result.description} className="rte__content !min-h-0 !p-0 text-sm" />
              </Suggestion>
              <Suggestion label="Search engines" action={applyButton("seo")}>
                <div className="rounded-md bg-muted/50 p-2.5">
                  <p className="text-[15px] leading-snug text-[#1a0dab] dark:text-sky-300">{result.seoTitle}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{result.seoDescription}</p>
                </div>
              </Suggestion>
            </div>
          )}

          <DialogFooter className="gap-2 sm:justify-between">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Close
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={result ? "outline" : "default"}
                disabled={state.isLoading}
                onClick={() => void generate()}
              >
                {result ? (
                  <>
                    <RefreshCwIcon /> Try again
                  </>
                ) : (
                  <>
                    <SparklesIcon /> Generate
                  </>
                )}
              </Button>
              {result && (
                <Button
                  type="button"
                  disabled={state.isLoading}
                  onClick={() => {
                    apply({ title: true, description: true, seo: true });
                    setOpen(false);
                  }}
                >
                  Use all
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Suggestion({
  label,
  action,
  note,
  children,
}: {
  label: string;
  action: React.ReactNode;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border p-3">
      <header className="mb-2 flex items-center justify-between gap-3">
        <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</h3>
        {action}
      </header>
      {children}
      {note && <p className="mt-1.5 text-[11px] text-muted-foreground">{note}</p>}
    </section>
  );
}
