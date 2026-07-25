"use client";

import { useEffect, useMemo, useState } from "react";
import periodsData from "@/data/periods.json";
import { FIELDS, recordToForm, formToRecord } from "@/lib/content/fields";
import { apiGet, apiPost, apiPatch, apiDelete } from "@/lib/api";

const THEME_CODES = periodsData.themes.map((t) => t.code);

function emptyForm(type) {
  const form = {};
  for (const f of FIELDS[type]) {
    form[f.key] = f.type === "themes" ? [] : f.type === "select" ? f.options[0] : "";
  }
  return form;
}

// A short, human label for a record in the list.
function summary(type, rec) {
  if (!rec) return "";
  switch (type) {
    case "events":
      return `${rec.title} · P${rec.period} · ${rec.year}`;
    case "flashcards":
      return `${rec.front} · P${rec.period}`;
    case "quizzes":
      return `P${rec.period} · ${String(rec.stem || "").slice(0, 60)}`;
    case "frq":
      return `${rec.type} · P${rec.period} · ${String(rec.prompt || "").slice(0, 60)}`;
    case "terms":
      return `${rec.term} · P${rec.period}`;
    default:
      return rec.id;
  }
}

export default function ContentEditor({ type, label }) {
  const [items, setItems] = useState(null);
  const [selectedId, setSelectedId] = useState(null); // null = creating new
  const [form, setForm] = useState(emptyForm(type));
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [savedAt, setSavedAt] = useState(0);

  // Reset the editor when the content type changes.
  useEffect(() => {
    setItems(null);
    setSelectedId(null);
    setForm(emptyForm(type));
    setQuery("");
    setError("");
  }, [type]);

  const load = () =>
    apiGet(`/api/content/${type}`)
      .then((d) => setItems(d.items || []))
      .catch(() => setItems([]));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, savedAt]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items || [];
    return (items || []).filter((r) => summary(type, r).toLowerCase().includes(q));
  }, [items, query, type]);

  const idField = FIELDS[type].find((f) => f.key === "id");

  const selectRecord = (rec) => {
    setSelectedId(rec.id);
    setForm(recordToForm(type, rec));
    setError("");
  };

  const startNew = () => {
    setSelectedId(null);
    setForm(emptyForm(type));
    setError("");
  };

  const setField = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const body = formToRecord(type, form);
      if (selectedId) {
        await apiPatch(`/api/content/${type}/${selectedId}`, body);
      } else {
        await apiPost(`/api/content/${type}`, body);
      }
      setSavedAt(Date.now());
      startNew();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this record? This cannot be undone.")) return;
    try {
      await apiDelete(`/api/content/${type}/${id}`);
      if (selectedId === id) startNew();
      setSavedAt(Date.now());
    } catch (err) {
      setError(err.message);
    }
  };

  const fields = FIELDS[type];

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* List */}
      <section className="rounded-xl border border-ink-200 bg-surface p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-serif text-lg font-bold text-ink-900">
            {label}{" "}
            <span className="text-xs font-normal text-ink-400">
              ({items ? items.length : "…"})
            </span>
          </h2>
          <button
            onClick={startNew}
            className="rounded-md bg-navy px-3 py-1 text-xs font-semibold text-parchment hover:bg-ink-800"
          >
            + New
          </button>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter…"
          className="mb-2 w-full rounded-md border border-ink-200 px-2.5 py-1.5 text-xs"
        />
        <div className="max-h-[60vh] space-y-1 overflow-y-auto">
          {filtered.map((r) => (
            <div
              key={r.id}
              className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs ${
                selectedId === r.id ? "border-navy bg-navy/5" : "border-ink-100 hover:border-ink-300"
              }`}
            >
              <button onClick={() => selectRecord(r)} className="flex-1 text-left">
                {summary(type, r)}
              </button>
              <button
                onClick={() => remove(r.id)}
                className="shrink-0 text-garnet hover:underline"
                title="Delete"
              >
                ✕
              </button>
            </div>
          ))}
          {items && filtered.length === 0 && (
            <p className="rounded-md bg-ink-50 p-3 text-center text-xs text-ink-400">No records.</p>
          )}
        </div>
      </section>

      {/* Form */}
      <section className="rounded-xl border border-ink-200 bg-surface p-4 shadow-sm">
        <h2 className="mb-3 font-serif text-lg font-bold text-ink-900">
          {selectedId ? "Edit record" : "New record"}
        </h2>
        <form onSubmit={save} className="space-y-3">
          {fields.map((f) => (
            <FieldInput key={f.key} field={f} value={form[f.key]} onChange={(v) => setField(f.key, v)} />
          ))}
          {error && <p className="rounded-md bg-garnet/10 px-3 py-2 text-xs text-garnet">{error}</p>}
          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="rounded-md bg-gold px-4 py-1.5 text-sm font-semibold text-navy hover:bg-gold/90 disabled:opacity-50"
            >
              {busy ? "Saving…" : selectedId ? "Save changes" : "Create record"}
            </button>
            {selectedId && idField && (
              <span className="self-center text-xs text-ink-400">
                id: <code className="rounded bg-ink-100 px-1">{selectedId}</code>
              </span>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}

function FieldInput({ field, value, onChange }) {
  const label = (
    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-600">
      {field.label}
      {field.hint && <span className="ml-1 font-normal normal-case text-ink-400">— {field.hint}</span>}
    </label>
  );

  if (field.type === "textarea" || field.type === "lines") {
    return (
      <div>
        {label}
        <textarea
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          rows={field.type === "lines" ? 4 : 3}
          className="w-full rounded-md border border-ink-200 px-2.5 py-1.5 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/20"
        />
      </div>
    );
  }
  if (field.type === "select") {
    return (
      <div>
        {label}
        <select
          value={value}
          onChange={(e) =>
            onChange(typeof field.options[0] === "number" ? Number(e.target.value) : e.target.value)
          }
          className="w-full rounded-md border border-ink-200 px-2.5 py-1.5 text-sm"
        >
          {field.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </div>
    );
  }
  if (field.type === "number") {
    return (
      <div>
        {label}
        <input
          type="number"
          step="any"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-md border border-ink-200 px-2.5 py-1.5 text-sm"
        />
      </div>
    );
  }
  if (field.type === "themes") {
    const sel = Array.isArray(value) ? value : [];
    return (
      <div>
        {label}
        <div className="flex flex-wrap gap-1.5">
          {THEME_CODES.map((c) => {
            const on = sel.includes(c);
            return (
              <button
                type="button"
                key={c}
                onClick={() => onChange(on ? sel.filter((x) => x !== c) : [...sel, c])}
                className={`rounded-full border px-2 py-0.5 text-xs ${
                  on ? "border-gold bg-gold/15 text-ink-900" : "border-ink-200 text-ink-500"
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  // default: text (also handles tags as comma-separated)
  return (
    <div>
      {label}
      <input
        type="text"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-ink-200 px-2.5 py-1.5 text-sm"
      />
    </div>
  );
}
