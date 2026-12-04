"use client";

import { useState, type FormEvent } from "react";
import {
  CircleAlertIcon,
  CircleCheckIcon,
  CircleMinusIcon,
  KeyRoundIcon,
  PlusIcon,
  SparklesIcon,
  Trash2Icon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useDeleteV1AdminAiKeysIdMutation,
  useGetV1AdminAiKeysQuery,
  usePostV1AdminAiKeysMutation,
  type GetV1AdminAiKeysApiResponse,
} from "../../store/api.generated";
import { errorMessage, fieldErrors } from "../../store/api-errors";
import { useCan } from "../../components/can";
import { ConfirmDialog } from "../../components/confirm-dialog";
import { formatDateTime } from "../../lib/format";
import { notifyError, notifySaved } from "../../lib/notify";

// AI (Integrations): the Gemini keys "Suggest with AI" uses. Several keys can be added; when one
// runs out of quota the next one takes over. Keys are checked with Google, stored encrypted and
// never shown again, only their last 4 characters.

type Key = GetV1AdminAiKeysApiResponse["keys"][number];

function keyState(k: Key): {
  label: string;
  variant: "default" | "secondary" | "outline" | "destructive";
  tone: string;
} {
  if (k.lastError && k.lastErrorAt && Date.now() - new Date(k.lastErrorAt).getTime() < 60 * 60_000) {
    return {
      label: k.lastError.startsWith("Out of quota") ? "Out of quota" : "Refused",
      variant: "destructive",
      tone: "text-destructive",
    };
  }
  return k.lastUsedAt
    ? { label: "Working", variant: "default", tone: "text-emerald-600 dark:text-emerald-400" }
    : { label: "Not used yet", variant: "secondary", tone: "text-muted-foreground" };
}

function AddKeyPopover() {
  const [open, setOpen] = useState(false);
  const [provider, setProvider] = useState<"gemini" | "tokenharbor">("tokenharbor");
  const [addKey, state] = usePostV1AdminAiKeysMutation();
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    try {
      const key = await addKey({
        body: {
          provider,
          name: String(form.get("name") ?? "").trim(),
          key: String(form.get("key") ?? "").trim(),
        },
      }).unwrap();
      notifySaved(`Key "${key.name}" added`);
      setErrors({});
      setOpen(false);
    } catch (error) {
      const fields = fieldErrors(error);
      setErrors(Object.keys(fields).length ? fields : { _form: [errorMessage(error)] });
    }
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setErrors({});
      }}
    >
      <PopoverTrigger
        render={
          <Button size="sm">
            <PlusIcon /> Add AI API key
          </Button>
        }
      />
      <PopoverContent align="end" className="w-80">
        <form onSubmit={submit} className="space-y-3">
          <PopoverHeader>
            <PopoverTitle>Add an AI API key</PopoverTitle>
            <PopoverDescription>
              {provider === "tokenharbor" ? (
                <>
                  Uses{" "}
                  <a href="https://tokenharbor.ai" target="_blank" rel="noreferrer" className="underline">
                    tokenharbor.ai/v1
                  </a>{" "}
                  (supports DeepSeek &amp; free models). Checked with TokenHarbor, then stored encrypted.
                </>
              ) : (
                <>
                  Create one at{" "}
                  <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="underline">
                    aistudio.google.com/apikey
                  </a>
                  . It&apos;s checked with Google, then stored encrypted.
                </>
              )}
            </PopoverDescription>
          </PopoverHeader>
          <FieldGroup className="gap-3">
            <Field>
              <FieldLabel htmlFor="ai-key-provider">Provider</FieldLabel>
              <select
                id="ai-key-provider"
                value={provider}
                onChange={(e) => setProvider(e.target.value as "gemini" | "tokenharbor")}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="tokenharbor">TokenHarbor (tokenharbor.ai)</option>
                <option value="gemini">Google Gemini</option>
              </select>
            </Field>
            <Field data-invalid={errors.name ? true : undefined}>
              <FieldLabel htmlFor="ai-key-name">Name</FieldLabel>
              <Input
                id="ai-key-name"
                name="name"
                required
                maxLength={60}
                placeholder={provider === "tokenharbor" ? "e.g. TokenHarbor Free" : "e.g. Main key, Backup key"}
                autoComplete="off"
              />
              <FieldError>{errors.name?.[0]}</FieldError>
            </Field>
            <Field data-invalid={errors.key ? true : undefined}>
              <FieldLabel htmlFor="ai-key-value">API key</FieldLabel>
              <Input
                id="ai-key-value"
                name="key"
                type="password"
                required
                minLength={10}
                maxLength={200}
                placeholder={provider === "tokenharbor" ? "th-… / sk-…" : "AIza…"}
                autoComplete="off"
                spellCheck={false}
                className="font-mono"
              />
              <FieldError>{errors.key?.[0]}</FieldError>
              <FieldDescription>You won&apos;t be able to see it again.</FieldDescription>
            </Field>
          </FieldGroup>
          {errors._form && <p className="text-xs text-destructive">{errors._form[0]}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={state.isLoading}>
              {state.isLoading ? "Checking…" : "Save key"}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}

export function AiKeysCard() {
  const keys = useGetV1AdminAiKeysQuery({});
  const canManage = useCan("settings.secrets.write");
  const [removeKey] = useDeleteV1AdminAiKeysIdMutation();
  const list = keys.data?.keys ?? [];
  const working = list.some((k) => keyState(k).label !== "Out of quota" && keyState(k).label !== "Refused");
  const status = !keys.data
    ? { label: "Checking…", variant: "outline" as const, Icon: CircleMinusIcon, tone: "text-muted-foreground" }
    : list.length
      ? working
        ? {
            label: "Ready",
            variant: "default" as const,
            Icon: CircleCheckIcon,
            tone: "text-emerald-600 dark:text-emerald-400",
          }
        : {
            label: "All keys failing",
            variant: "destructive" as const,
            Icon: CircleAlertIcon,
            tone: "text-destructive",
          }
      : keys.data?.envKey
        ? {
            label: "Using server key",
            variant: "secondary" as const,
            Icon: CircleCheckIcon,
            tone: "text-muted-foreground",
          }
        : { label: "Not set up", variant: "outline" as const, Icon: CircleMinusIcon, tone: "text-muted-foreground" };

  return (
    <Card size="sm" role="region" aria-labelledby="ai-card-title" className="mb-4">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle id="ai-card-title" className="flex items-center gap-2">
              <status.Icon className={`size-4 shrink-0 ${status.tone}`} aria-hidden />
              AI (Gemini &amp; TokenHarbor)
              <Badge variant={status.variant}>{status.label}</Badge>
            </CardTitle>
            <CardDescription className="max-w-2xl">
              Writes product copy and blog articles (
              <SparklesIcon className="inline size-3" aria-hidden /> Suggest / Write with AI). Add Gemini or TokenHarbor keys: when one
              reaches its quota, the next one is used automatically.
            </CardDescription>
          </div>
          {canManage && <AddKeyPopover />}
        </div>
      </CardHeader>
      <CardContent className="text-xs">
        {keys.isLoading ? (
          <Skeleton className="h-12 w-full" />
        ) : keys.error ? (
          <p className="text-destructive">{errorMessage(keys.error)}</p>
        ) : list.length === 0 ? (
          <p className="rounded-md bg-muted p-2">
            {keys.data?.envKey
              ? "Using the key from the server's environment (GEMINI_API_KEY). Add keys here to manage them without a redeploy."
              : "No key yet. Add a Gemini API key to turn on Suggest with AI."}
          </p>
        ) : (
          <ul className="divide-y rounded-md border">
            {list.map((k) => {
              const s = keyState(k);
              return (
                <li key={k.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2">
                  <KeyRoundIcon className={`size-3.5 shrink-0 ${s.tone}`} aria-hidden />
                  <span className="min-w-28 font-medium">{k.name}</span>
                  <Badge variant="outline">{k.provider === "tokenharbor" ? "TokenHarbor" : "Gemini"}</Badge>
                  <span className="font-mono text-muted-foreground">••••{k.last4}</span>
                  <Badge variant={s.variant}>{s.label}</Badge>
                  <span className="text-muted-foreground">
                    {k.lastUsedAt
                      ? `Last used ${formatDateTime(k.lastUsedAt)}`
                      : `Added ${formatDateTime(k.createdAt)}`}
                  </span>
                  {canManage && (
                    <span className="ml-auto">
                      <ConfirmDialog
                        trigger={
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            className="hover:text-destructive"
                            aria-label={`Remove ${k.name}`}
                          >
                            <Trash2Icon />
                          </Button>
                        }
                        title={`Remove "${k.name}"?`}
                        description="Suggest with AI stops using this key. The key itself keeps working in Google; delete it there too if it's no longer needed."
                        confirmLabel="Remove key"
                        destructive
                        onConfirm={() =>
                          removeKey({ id: k.id })
                            .unwrap()
                            .then(() => notifySaved(`Key "${k.name}" removed`), notifyError)
                        }
                      />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {keys.data && (
          <p className="mt-2 text-muted-foreground">
            Default model {keys.data.defaultModel}; when it&apos;s busy, {keys.data.fallbackModel}. Staff can pick
            another model next to Suggest with AI.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
