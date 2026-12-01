import { useState } from "react";
import { ChevronDown, LockKeyhole } from "lucide-react";
import { updateSensorDescription } from "../api/datasets";
import type { SchemaColumn } from "../types/dataset";
import { Alert, Badge, Button, FieldInput, Label, Panel } from "./ui";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./ui/collapsible";

const MAX_CHARS = 500;

type Props = {
  columns: SchemaColumn[];
  password: string;
  onPasswordChange: (password: string) => void;
  onSaved: (name: string, description: string) => void;
};

export function SensorDescriptionsPanel({
  columns,
  password,
  onPasswordChange,
  onSaved,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const missing = columns.filter((column) => !column.description).length;
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? columns.filter((column) =>
        `${column.name} ${column.description ?? ""}`
          .toLowerCase()
          .includes(needle),
      )
    : columns;

  async function save(name: string) {
    const description = (drafts[name] ?? "").trim();
    setSaving(name);
    setError(null);
    try {
      await updateSensorDescription(name, description, password);
      onSaved(name, description);
      setDrafts((current) => {
        const next = { ...current };
        delete next[name];
        return next;
      });
    } catch (err) {
      setError(
        `${name}: ${err instanceof Error ? err.message : "Failed to save"}`,
      );
    } finally {
      setSaving(null);
    }
  }

  return (
    <Panel className="p-4">
      <Collapsible open={open} onOpenChange={setOpen} className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-semibold">Sensor Descriptions</h3>
            <p className="text-sm text-muted">
              Shared by every dataset and user.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {missing > 0 && <Badge tone="warning">{missing} missing</Badge>}
            <CollapsibleTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`${open ? "Collapse" : "Expand"} sensor descriptions`}
              >
                <ChevronDown
                  size={16}
                  aria-hidden="true"
                  className={`transition-transform ${open ? "rotate-180" : ""}`}
                />
              </Button>
            </CollapsibleTrigger>
          </div>
        </div>
        <CollapsibleContent className="grid gap-3">
          <div className="grid gap-3 md:grid-cols-2">
            <Label className="grid gap-1.5">
              Upload Password
              <span className="relative">
                <LockKeyhole
                  size={14}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle"
                />
                <FieldInput
                  type="password"
                  value={password}
                  onChange={(event) => onPasswordChange(event.target.value)}
                  className="w-full pl-9"
                  aria-label="Sensor descriptions upload password"
                />
              </span>
            </Label>
            <Label className="grid gap-1.5">
              Search
              <FieldInput
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Channel or description..."
              />
            </Label>
          </div>
          {error && <Alert tone="danger">{error}</Alert>}
          <ul className="grid max-h-[28rem] gap-2 overflow-y-auto pr-1">
            {visible.map((column) => {
              const saved = column.description ?? "";
              const draft = drafts[column.name] ?? saved;
              const dirty = draft.trim() !== saved;
              return (
                <li key={column.name}>
                  <form
                    className="grid items-center gap-2 md:grid-cols-[14rem_1fr_auto]"
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (dirty && password) void save(column.name);
                    }}
                  >
                    <span
                      className="truncate text-sm font-medium"
                      title={column.name}
                    >
                      {column.display_name || column.name}
                    </span>
                    <FieldInput
                      type="text"
                      value={draft}
                      maxLength={MAX_CHARS}
                      placeholder="No description"
                      aria-label={`${column.name} description`}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [column.name]: event.target.value,
                        }))
                      }
                    />
                    <Button
                      type="submit"
                      size="sm"
                      variant="secondary"
                      disabled={!dirty || !password || saving !== null}
                      title={password ? undefined : "Enter the upload password"}
                    >
                      {saving === column.name ? "Saving" : "Save"}
                    </Button>
                  </form>
                </li>
              );
            })}
          </ul>
        </CollapsibleContent>
      </Collapsible>
    </Panel>
  );
}
