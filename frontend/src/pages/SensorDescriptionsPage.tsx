import { useEffect, useState } from "react";
import { LockKeyhole, Plus, Trash2 } from "lucide-react";
import {
  listSensorDescriptions,
  updateSensorDescription,
} from "../api/datasets";
import {
  Alert,
  Badge,
  Button,
  FieldInput,
  Label,
  Panel,
} from "../components/ui";

const MAX_CHARS = 500;

export function SensorDescriptionsPage() {
  const [descriptions, setDescriptions] = useState<Record<string, string>>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState("");
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listSensorDescriptions()
      .then(setDescriptions)
      .catch((err: unknown) =>
        setLoadError(err instanceof Error ? err.message : "Failed to load"),
      )
      .finally(() => setLoading(false));
  }, []);

  async function save(name: string, raw: string) {
    const description = raw.trim();
    setSaving(name);
    setError(null);
    try {
      await updateSensorDescription(name, description, password);
      setDescriptions((current) => {
        const next = { ...current };
        if (description) next[name] = description;
        else delete next[name];
        return next;
      });
      setDrafts((current) => {
        const next = { ...current };
        delete next[name];
        return next;
      });
      return true;
    } catch (err) {
      setError(
        `${name}: ${err instanceof Error ? err.message : "Failed to save"}`,
      );
      return false;
    } finally {
      setSaving(null);
    }
  }

  const names = Object.keys(descriptions).sort();
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? names.filter((name) =>
        `${name} ${descriptions[name]}`.toLowerCase().includes(needle),
      )
    : names;
  const trimmedNewName = newName.trim();
  const busy = saving !== null;

  return (
    <main className="grid gap-4">
      <Panel className="grid gap-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">Sensor Descriptions</h2>
            <p className="text-sm text-muted">
              Shown under channel names when building graphs. Shared by every
              dataset and user.
            </p>
          </div>
          {!loading && !loadError && (
            <Badge tone="info">{names.length} sensors</Badge>
          )}
        </div>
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
                onChange={(event) => setPassword(event.target.value)}
                className="w-full pl-9"
                aria-label="Upload password"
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
        <form
          className="grid items-end gap-2 md:grid-cols-[16rem_1fr_auto]"
          onSubmit={async (event) => {
            event.preventDefault();
            if (await save(trimmedNewName, newDescription)) {
              setNewName("");
              setNewDescription("");
            }
          }}
        >
          <Label className="grid gap-1.5">
            New sensor (exact channel name)
            <FieldInput
              type="text"
              value={newName}
              maxLength={200}
              onChange={(event) => setNewName(event.target.value)}
            />
          </Label>
          <Label className="grid gap-1.5">
            Description
            <FieldInput
              type="text"
              value={newDescription}
              maxLength={MAX_CHARS}
              onChange={(event) => setNewDescription(event.target.value)}
            />
          </Label>
          <Button
            type="submit"
            variant="primary"
            disabled={
              !password ||
              busy ||
              !trimmedNewName ||
              !newDescription.trim() ||
              trimmedNewName in descriptions
            }
          >
            <Plus size={15} aria-hidden="true" />
            Add
          </Button>
        </form>
        {error && <Alert tone="danger">{error}</Alert>}
        {!password && (
          <p className="text-xs text-muted">
            Enter the upload password to edit.
          </p>
        )}
      </Panel>
      <Panel className="p-4">
        {loading && <p className="text-sm text-muted">Loading...</p>}
        {loadError && <Alert tone="danger">Load failed: {loadError}</Alert>}
        <ul className="grid gap-2">
          {visible.map((name) => {
            const saved = descriptions[name];
            const draft = drafts[name] ?? saved;
            const dirty = draft.trim() !== saved;
            return (
              <li key={name}>
                <form
                  className="grid items-center gap-2 md:grid-cols-[16rem_1fr_auto_auto]"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (dirty && draft.trim() && password)
                      void save(name, draft);
                  }}
                >
                  <span className="truncate text-sm font-medium" title={name}>
                    {name}
                  </span>
                  <FieldInput
                    type="text"
                    value={draft}
                    maxLength={MAX_CHARS}
                    aria-label={`${name} description`}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [name]: event.target.value,
                      }))
                    }
                  />
                  <Button
                    type="submit"
                    size="sm"
                    variant="secondary"
                    disabled={!dirty || !draft.trim() || !password || busy}
                  >
                    {saving === name ? "Saving" : "Save"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`Delete ${name}`}
                    disabled={!password || busy}
                    onClick={() => void save(name, "")}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </Button>
                </form>
              </li>
            );
          })}
        </ul>
        {!loading && !loadError && visible.length === 0 && (
          <p className="text-sm text-muted">No matching sensors.</p>
        )}
      </Panel>
    </main>
  );
}
