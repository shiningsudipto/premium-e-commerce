"use client";

import { useState } from "react";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCan } from "../../components/can";
import { ConfirmDialog } from "../../components/confirm-dialog";
import { PageHeader } from "../../components/console-shell";
import { notifyError, notifySaved } from "../../lib/notify";
import { errorMessage, fieldErrors } from "../../store/api-errors";
import {
  useDeleteV1AdminAttributesIdMutation,
  useGetV1AdminAttributesQuery,
  usePostV1AdminAttributesMutation,
  usePutV1AdminAttributesIdMutation,
  type GetV1AdminAttributesApiResponse,
  type PostV1AdminAttributesApiArg,
} from "../../store/api.generated";

type AttributeRow = GetV1AdminAttributesApiResponse[number];
type AttributeType = PostV1AdminAttributesApiArg["body"]["type"];

const ATTRIBUTE_TYPES: { value: AttributeType; label: string }[] = [
  { value: "SELECT", label: "Single select" },
  { value: "MULTI_SELECT", label: "Multi select" },
  { value: "TEXT", label: "Text" },
  { value: "NUMBER", label: "Number" },
  { value: "BOOLEAN", label: "Boolean" },
  { value: "COLOR", label: "Color" },
  { value: "DATE", label: "Date" },
];

type ValueDraft = { value: string; label: string; swatch: string };

const toHandle = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^[^a-z]+/, "")
    .replace(/_+$/, "");

function parsePresetValues(raw: unknown): ValueDraft[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = (item ?? {}) as { value?: unknown; label?: unknown; swatch?: unknown };
    return {
      value: String(obj.value ?? ""),
      label: String(obj.label ?? obj.value ?? ""),
      swatch: typeof obj.swatch === "string" ? obj.swatch : "",
    };
  });
}

export function AttributesScreen() {
  const canWrite = useCan("products.write");
  const { data, isLoading, error, refetch } = useGetV1AdminAttributesQuery({});
  const [createAttr, createState] = usePostV1AdminAttributesMutation();
  const [updateAttr, updateState] = usePutV1AdminAttributesIdMutation();
  const [deleteAttr, deleteState] = useDeleteV1AdminAttributesIdMutation();

  const [editing, setEditing] = useState<AttributeRow | "new" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AttributeRow | null>(null);

  const [handle, setHandle] = useState("");
  const [label, setLabel] = useState("");
  const [type, setType] = useState<AttributeType>("SELECT");
  const [filterable, setFilterable] = useState(true);
  const [displayType, setDisplayType] = useState("");
  const [position, setPosition] = useState("0");
  const [values, setValues] = useState<ValueDraft[]>([]);
  const [formErrors, setFormErrors] = useState<Record<string, string[]>>({});

  function openNew() {
    setEditing("new");
    setHandle("");
    setLabel("");
    setType("SELECT");
    setFilterable(true);
    setDisplayType("");
    setPosition(String((data?.length ?? 0) + 1));
    setValues([{ value: "", label: "", swatch: "" }]);
    setFormErrors({});
  }

  function openEdit(attr: AttributeRow) {
    setEditing(attr);
    setHandle(attr.handle);
    setLabel(attr.label);
    setType(attr.type);
    setFilterable(attr.filterable);
    setDisplayType(attr.displayType ?? "");
    setPosition(String(attr.position ?? 0));
    const parsed = parsePresetValues(attr.values);
    setValues(parsed.length ? parsed : []);
    setFormErrors({});
  }

  async function save() {
    if (!editing) return;
    const cleanHandle = editing === "new" ? handle.trim() || toHandle(label) : editing.handle;
    const cleanLabel = label.trim();
    if (!cleanLabel) {
      setFormErrors({ label: ["Enter a label"] });
      return;
    }
    if (!/^[a-z][a-z0-9_]*$/.test(cleanHandle)) {
      setFormErrors({ handle: ["Start with a letter; use lowercase letters, numbers, and underscores"] });
      return;
    }
    const cleanValues = values
      .map((v) => ({
        value: v.value.trim() || toHandle(v.label),
        label: v.label.trim() || v.value.trim(),
        ...(v.swatch.trim() ? { swatch: v.swatch.trim() } : {}),
      }))
      .filter((v) => v.value && v.label);

    const body: PostV1AdminAttributesApiArg["body"] = {
      handle: cleanHandle,
      label: cleanLabel,
      type,
      filterable,
      displayType: displayType.trim() || null,
      position: Number.isFinite(Number(position)) ? Math.trunc(Number(position)) : 0,
      values: cleanValues,
    };

    try {
      if (editing === "new") {
        await createAttr({ body }).unwrap();
        notifySaved("Attribute created");
      } else {
        await updateAttr({ id: editing.id, body }).unwrap();
        notifySaved("Attribute updated");
      }
      setEditing(null);
    } catch (e) {
      const fe = fieldErrors(e);
      if (Object.keys(fe).length) setFormErrors(fe);
      else notifyError(e);
    }
  }

  async function remove() {
    if (!confirmDelete) return;
    try {
      await deleteAttr({ id: confirmDelete.id }).unwrap();
      notifySaved("Attribute deleted");
      setConfirmDelete(null);
    } catch (e) {
      notifyError(e);
    }
  }

  const saving = createState.isLoading || updateState.isLoading;
  const rows = data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attributes"
        description="Define filterable product attributes like Material, Care, or Finish."
        actions={
          canWrite ? (
            <Button onClick={openNew}>
              <PlusIcon />
              New attribute
            </Button>
          ) : undefined
        }
      />

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : error ? (
        <Alert variant="destructive">
          <AlertDescription className="flex items-center justify-between gap-4">
            <span>{errorMessage(error)}</span>
            <Button type="button" size="sm" variant="outline" onClick={() => refetch()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : rows.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center space-y-3">
          <p className="text-base font-medium">No attributes yet</p>
          <p className="text-sm text-muted-foreground">
            Create attributes like Material so merchants can tag products and shoppers can filter by them.
          </p>
          {canWrite ? (
            <Button onClick={openNew}>
              <PlusIcon />
              New attribute
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Label</TableHead>
                <TableHead>Handle</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Values</TableHead>
                <TableHead>Filterable</TableHead>
                <TableHead className="w-28 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((attr) => {
                const presets = parsePresetValues(attr.values);
                return (
                  <TableRow key={attr.id}>
                    <TableCell className="font-medium">{attr.label}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{attr.handle}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{attr.type}</Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {presets.length > 0
                        ? presets.map((p) => p.label || p.value).join(", ")
                        : "Free-form"}
                    </TableCell>
                    <TableCell>{attr.filterable ? <Badge variant="secondary">Yes</Badge> : "No"}</TableCell>
                    <TableCell className="text-right">
                      {canWrite ? (
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            aria-label={`Edit ${attr.label}`}
                            onClick={() => openEdit(attr)}
                          >
                            <PencilIcon />
                          </Button>
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            aria-label={`Delete ${attr.label}`}
                            onClick={() => setConfirmDelete(attr)}
                          >
                            <Trash2Icon />
                          </Button>
                        </div>
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "New attribute" : `Edit ${editing?.label ?? "attribute"}`}</DialogTitle>
            <DialogDescription>
              Attributes appear in the product editor and storefront filter sidebar when Filterable is enabled.
            </DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <Field data-invalid={formErrors.label ? true : undefined}>
              <FieldLabel htmlFor="attr-label">Label</FieldLabel>
              <Input
                id="attr-label"
                value={label}
                placeholder="Material"
                onChange={(e) => {
                  const v = e.target.value;
                  setLabel(v);
                  if (editing === "new" && !handle) {
                    // keep handle auto-derived when empty
                  }
                }}
              />
              {formErrors.label?.[0] && <p className="text-xs text-destructive">{formErrors.label[0]}</p>}
            </Field>

            <Field data-invalid={formErrors.handle ? true : undefined}>
              <FieldLabel htmlFor="attr-handle">Handle</FieldLabel>
              <Input
                id="attr-handle"
                value={handle}
                disabled={editing !== "new"}
                placeholder={toHandle(label) || "material"}
                onChange={(e) => setHandle(e.target.value)}
              />
              <FieldDescription>
                {editing === "new"
                  ? "Lowercase key stored on products (letters, numbers, underscores)."
                  : "Fixed after creation because products store values by handle."}
              </FieldDescription>
              {formErrors.handle?.[0] && <p className="text-xs text-destructive">{formErrors.handle[0]}</p>}
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="attr-type">Type</FieldLabel>
                <Select value={type} onValueChange={(v) => setType(v as AttributeType)}>
                  <SelectTrigger id="attr-type" className="w-full">
                    <SelectValue>{ATTRIBUTE_TYPES.find((t) => t.value === type)?.label ?? type}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {ATTRIBUTE_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="attr-pos">Position</FieldLabel>
                <Input
                  id="attr-pos"
                  type="number"
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4 items-center">
              <Field>
                <FieldLabel htmlFor="attr-display">Display style</FieldLabel>
                <Select value={displayType || "list"} onValueChange={(v) => setDisplayType(v === "list" ? "" : String(v))}>
                  <SelectTrigger id="attr-display" className="w-full">
                    <SelectValue>{displayType === "swatch" ? "Swatch" : "Checkbox list"}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="list">Checkbox list</SelectItem>
                    <SelectItem value="swatch">Swatch</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <Field orientation="horizontal" className="pt-6">
                <Switch id="attr-filterable" checked={filterable} onCheckedChange={setFilterable} />
                <FieldLabel htmlFor="attr-filterable">Filterable on storefront</FieldLabel>
              </Field>
            </div>

            {(type === "SELECT" || type === "MULTI_SELECT" || values.length > 0) && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <FieldLabel>Preset values</FieldLabel>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setValues((prev) => [...prev, { value: "", label: "", swatch: "" }])}
                  >
                    <PlusIcon />
                    Add value
                  </Button>
                </div>
                {values.map((v, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_1fr_80px_auto] gap-2 items-center">
                    <Input
                      placeholder="Label (e.g. Leather)"
                      value={v.label}
                      onChange={(e) => {
                        const nextLabel = e.target.value;
                        setValues((prev) =>
                          prev.map((item, j) =>
                            j === idx
                              ? {
                                  ...item,
                                  label: nextLabel,
                                  value: item.value === "" || item.value === toHandle(item.label)
                                    ? toHandle(nextLabel)
                                    : item.value,
                                }
                              : item,
                          ),
                        );
                      }}
                    />
                    <Input
                      placeholder="Value key"
                      value={v.value}
                      onChange={(e) =>
                        setValues((prev) =>
                          prev.map((item, j) => (j === idx ? { ...item, value: e.target.value } : item)),
                        )
                      }
                    />
                    <Input
                      placeholder="#hex"
                      value={v.swatch}
                      onChange={(e) =>
                        setValues((prev) =>
                          prev.map((item, j) => (j === idx ? { ...item, swatch: e.target.value } : item)),
                        )
                      }
                    />
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label="Remove value"
                      onClick={() => setValues((prev) => prev.filter((_, j) => j !== idx))}
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {formErrors._form && (
              <Alert variant="destructive">
                <AlertDescription>{formErrors._form[0]}</AlertDescription>
              </Alert>
            )}
          </FieldGroup>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="button" disabled={saving} onClick={save}>
              {saving ? "Saving…" : editing === "new" ? "Create attribute" : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDelete !== null}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
        title={`Delete ${confirmDelete?.label ?? "attribute"}?`}
        description="This removes the attribute definition from Admin and storefront filters. Existing product JSON values remain untouched."
        confirmLabel={deleteState.isLoading ? "Deleting…" : "Delete"}
        onConfirm={remove}
      />
    </div>
  );
}
