"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { GlobeIcon, InfoIcon, LockIcon, RotateCcwIcon, SearchIcon, UploadIcon, XIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { errorMessage, fieldErrors } from "../../store/api-errors";
import {
  useDeleteV1AdminSettingsKeyMutation,
  useGetV1AdminChannelsQuery,
  useGetV1AdminMarketsQuery,
  useGetV1AdminSettingsQuery,
  usePostV1AdminMediaUploadMutation,
  usePutV1AdminSettingsKeyMutation,
  type GetV1AdminSettingsApiResponse,
  type PostV1AdminMediaUploadApiArg,
} from "../../store/api.generated";
import { useCan, useMe } from "../../components/can";
import { SchemaField } from "../../components/json-schema-form/schema-field";
import { humanize, validate, type JsonSchema } from "../../components/json-schema-form/schema";
import { formatDateTime } from "../../lib/format";
import { notifyError, notifySaved } from "../../lib/notify";
import { can } from "../../lib/permissions";
import { HelpContent } from "./help-content";
import { SETTING_HELP, type SettingHelp } from "./setting-help";

type Setting = GetV1AdminSettingsApiResponse[number];
type Scope = Setting["scopes"][number];
type ScopeRef = { scope: Scope; scopeId: string | null };

const SECRET_MASK_HINT = "Stored securely. Enter a new value to replace it.";

// Settings screens are generated from the API's registry (spec §2.3): every setting describes
// itself with a JSON Schema, its allowed scopes and the permission needed to change it.
export function SettingsScreen() {
  const settings = useGetV1AdminSettingsQuery({});
  const markets = useGetV1AdminMarketsQuery({});
  const channels = useGetV1AdminChannelsQuery({});
  const [group, setGroup] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const groups = useMemo(() => [...new Set(settings.data?.map((s) => s.group) ?? [])].sort(), [settings.data]);
  const activeGroup = group ?? groups[0] ?? null;
  const query = search.trim().toLowerCase();
  const visible = (settings.data ?? []).filter((s) =>
    query ? searchText(s).includes(query) : s.group === activeGroup,
  );

  if (settings.error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{errorMessage(settings.error)}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <div className="space-y-3">
        <div className="relative">
          <SearchIcon
            className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground"
            aria-hidden
          />
          <Input
            aria-label="Search settings"
            placeholder="Search settings"
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <nav aria-label="Setting groups" className="flex gap-1 overflow-x-auto lg:flex-col">
          {settings.isLoading
            ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-7 w-full" />)
            : groups.map((g) => (
                <button
                  key={g}
                  type="button"
                  aria-current={!query && g === activeGroup ? "true" : undefined}
                  onClick={() => {
                    setGroup(g);
                    setSearch("");
                  }}
                  className="shrink-0 rounded-md px-2.5 py-1.5 text-left text-sm text-muted-foreground hover:bg-muted aria-[current=true]:bg-accent aria-[current=true]:font-medium aria-[current=true]:text-accent-foreground"
                >
                  {humanize(g)}
                </button>
              ))}
        </nav>
        <div className="pt-2 border-t text-xs">
          <Link
            href="/admin/domains"
            className="flex items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <GlobeIcon className="h-4 w-4 text-primary" />
            <span>Store Domains &rarr;</span>
          </Link>
        </div>
      </div>

      <div className="space-y-4">
        {settings.isLoading && Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-40 w-full" />)}
        {!settings.isLoading && visible.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">No settings match “{search}”.</p>
        )}
        {visible.map((setting) => (
          <SettingCard
            key={setting.key}
            setting={setting}
            markets={markets.data ?? []}
            channels={channels.data ?? []}
          />
        ))}
      </div>
    </div>
  );
}

// what the search box looks through: the key, the short description and the help text
function searchText(s: Setting) {
  const help = SETTING_HELP[s.key];
  return [s.key, s.description, help?.what, help?.why, ...(help?.effects ?? [])].join(" ").toLowerCase();
}

// The explanation behind a setting's info button: what it is, why to change it, what it does,
// a recommended value and pitfalls.
function SettingHelpPanel({ id, help, fallback }: { id: string; help: SettingHelp | undefined; fallback: string }) {
  return (
    <div id={id} className="mb-4 rounded-md border bg-muted/40 p-4 text-sm">
      {help ? <HelpContent help={help} /> : <p>{fallback || "No further details for this setting yet."}</p>}
    </div>
  );
}

function storedAt(setting: Setting, ref: ScopeRef) {
  return setting.values.find((v) => v.scope === ref.scope && (v.scopeId ?? null) === (ref.scopeId ?? null));
}

// What applies at a scope when nothing is stored there: the global value, then the default.
function fallbackFor(setting: Setting, ref: ScopeRef) {
  if (ref.scope === "global") return { value: setting.default, source: "default" };
  const global = storedAt(setting, { scope: "global", scopeId: null });
  return global ? { value: global.value, source: "global value" } : { value: setting.default, source: "default" };
}

export function SettingCard({
  setting,
  markets,
  channels,
}: {
  setting: Setting;
  markets: { id: string; handle: string; name: string }[];
  channels: { id: string; handle: string; name: string }[];
}) {
  const me = useMe();
  const scopeOptions = useMemo(
    () =>
      setting.scopes.flatMap((scope): (ScopeRef & { label: string })[] => {
        if (scope === "global") return [{ scope, scopeId: null, label: "All markets and channels" }];
        const list = scope === "market" ? markets : channels;
        return list.map((item) => ({ scope, scopeId: item.id, label: `${humanize(scope)}: ${item.name}` }));
      }),
    [setting.scopes, markets, channels],
  );
  const [refIndex, setRefIndex] = useState(0);
  const ref = scopeOptions[refIndex] ?? scopeOptions[0] ?? { scope: "global" as const, scopeId: null, label: "" };
  const stored = storedAt(setting, ref);
  const fallback = fallbackFor(setting, ref);
  const writable =
    can(me.data?.permissions, setting.permission) &&
    (!setting.secret || can(me.data?.permissions, "settings.secrets.write"));

  const initial = setting.secret ? "" : stored ? stored.value : fallback.value;
  const draftKey = `${refIndex}:${stored?.version ?? "none"}`;
  const [draft, setDraft] = useState<{ key: string; value: unknown }>({ key: draftKey, value: initial });
  const value = draft.key === draftKey ? draft.value : initial;
  const dirty = JSON.stringify(value) !== JSON.stringify(initial);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const localErrors = dirty ? validate(setting.schema as JsonSchema, value) : {};
  const errors = { ...serverErrors, ...localErrors };

  // both mutations refetch the registry (OpenAPI tag), so a version conflict shows the latest value
  const [saveSetting, save] = usePutV1AdminSettingsKeyMutation();
  const [resetSetting, reset] = useDeleteV1AdminSettingsKeyMutation();
  const onError = (error: unknown) => {
    const fields = fieldErrors(error);
    setServerErrors(fields._form ? { "": fields._form[0]! } : {});
    notifyError(error);
  };

  const label = humanize(setting.key.slice(setting.group.length + 1) || setting.key);
  const [helpOpen, setHelpOpen] = useState(false);
  const helpId = `setting-help-${setting.key.replace(/\W+/g, "-")}`;

  return (
    <section
      aria-labelledby={`setting-${setting.key}`}
      className="rounded-lg border bg-card p-5"
      data-testid={`setting-${setting.key}`}
    >
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 id={`setting-${setting.key}`} className="flex items-center gap-2 font-medium">
            {label}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-6 text-muted-foreground"
              aria-expanded={helpOpen}
              aria-controls={helpId}
              aria-label={
                helpOpen ? `Hide details about ${label}` : `About ${label}: what it does and recommended value`
              }
              title={helpOpen ? "Hide details" : "What is this?"}
              onClick={() => setHelpOpen((o) => !o)}
            >
              {helpOpen ? <XIcon /> : <InfoIcon />}
            </Button>
            {setting.secret && (
              <Badge variant="outline" className="gap-1">
                <LockIcon className="size-3" /> Secret
              </Badge>
            )}
          </h2>
          <p className="text-sm text-muted-foreground">{setting.description}</p>
          <p className="font-mono text-[11px] text-muted-foreground/80">{setting.key}</p>
        </div>
        {scopeOptions.length > 1 && (
          <Select value={String(refIndex)} onValueChange={(v) => setRefIndex(Number(v))}>
            <SelectTrigger aria-label={`Scope for ${label}`} className="w-60" size="sm">
              <SelectValue>{ref.label}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {scopeOptions.map((o, i) => (
                <SelectItem key={`${o.scope}:${o.scopeId}`} value={String(i)}>
                  {o.label}
                  {storedAt(setting, o) ? " •" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </header>

      {helpOpen && <SettingHelpPanel id={helpId} help={SETTING_HELP[setting.key]} fallback={setting.description} />}

      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (Object.keys(localErrors).length) return;
          saveSetting({
            key: setting.key,
            body: { scope: ref.scope, scopeId: ref.scopeId, value, ...(stored ? { version: stored.version } : {}) },
          })
            .unwrap()
            .then(() => {
              setServerErrors({});
              notifySaved(`${humanize(setting.key)} saved. The storefront picks it up within seconds.`);
            }, onError);
        }}
      >
        {setting.key === "footer.logo_url" ? (
          <LogoUrlField
            value={typeof value === "string" ? value : ""}
            onChange={(next) => setDraft({ key: draftKey, value: next })}
            error={errors[""]}
            disabled={!writable || save.isLoading}
          />
        ) : (
          <SchemaField
            schema={setting.schema as JsonSchema}
            value={value}
            onChange={(next) => setDraft({ key: draftKey, value: next })}
            label="Value"
            description={setting.secret ? SECRET_MASK_HINT : undefined}
            errors={errors}
            disabled={!writable || save.isLoading}
            secret={setting.secret}
          />
        )}

        <footer className="flex flex-wrap items-center gap-3 border-t pt-4 text-xs text-muted-foreground">
          <span className={cn(stored && "text-foreground")}>
            {stored
              ? `Set here · updated ${formatDateTime(stored.updatedAt)}`
              : `Not set here · uses the ${fallback.source}`}
          </span>
          {!writable && <span>· Read-only for your role ({setting.permission})</span>}
          {writable && (
            <div className="ml-auto flex gap-2">
              {stored && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={reset.isLoading}
                  onClick={() =>
                    resetSetting({
                      key: setting.key,
                      scope: ref.scope,
                      ...(ref.scopeId ? { scopeId: ref.scopeId } : {}),
                    })
                      .unwrap()
                      .then(() => notifySaved(`${humanize(setting.key)} now uses the ${fallback.source}.`), onError)
                  }
                >
                  <RotateCcwIcon /> Use {fallback.source}
                </Button>
              )}
              <Button
                type="submit"
                size="sm"
                disabled={!dirty || save.isLoading || Object.keys(localErrors).length > 0}
              >
                {save.isLoading ? "Saving…" : "Save"}
              </Button>
            </div>
          )}
        </footer>
      </form>
    </section>
  );
}

function LogoUrlField({
  value,
  onChange,
  error,
  disabled,
}: {
  value: string;
  onChange: (next: string) => void;
  error?: string;
  disabled?: boolean;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploadMedia, upload] = usePostV1AdminMediaUploadMutation();
  const canUpload = useCan("media.write");

  async function handleFile(file: File) {
    try {
      const form = new FormData();
      form.append("file", file);
      const media = await uploadMedia({ body: form as unknown as PostV1AdminMediaUploadApiArg["body"] }).unwrap();
      onChange(media.url);
      notifySaved(`${file.name} uploaded. Click Save to apply it to the footer.`);
    } catch (err) {
      notifyError(err instanceof Error ? { data: { code: "UPLOAD", message: `${file.name}: ${err.message}` } } : err);
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label="Logo URL"
          placeholder="https://... or upload an image"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled || upload.isLoading}
          className="min-w-[14rem] flex-1"
        />
        {canUpload && (
          <>
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
              className="hidden"
              disabled={disabled || upload.isLoading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || upload.isLoading}
              onClick={() => fileInput.current?.click()}
            >
              <UploadIcon className="size-4" />
              {upload.isLoading ? "Uploading…" : "Upload logo"}
            </Button>
          </>
        )}
        {value && !disabled && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}>
            Clear
          </Button>
        )}
      </div>
      {value && (
        <div className="inline-flex items-center gap-3 rounded-md border bg-neutral-900 px-3 py-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- logo URL may be external */}
          <img src={value} alt="Footer logo preview" className="h-9 w-auto max-w-[12rem] object-contain" />
        </div>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
