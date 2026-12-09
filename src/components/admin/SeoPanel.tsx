import { useEffect, useMemo, useRef, useState } from "react";
import { Pencil, Plus, RotateCcw, X } from "lucide-react";
import { adminList } from "@/integrations/api/admin.api";
import { authApi } from "@/integrations/api/auth.api";
import { guides } from "@/lib/guides";
import { services } from "@/lib/services";
import {
  Badge,
  Card,
  CardHeader,
  DataTable,
  Field,
  FilterSelect,
  Pagination,
  SearchInput,
  Toolbar,
  inputCls,
  usePagination,
  type Column,
} from "./ui";

type Row = {
  path: string;
  title: string | null;
  description: string | null;
  og_image_url: string | null;
  noindex: boolean;
};

const input = inputCls;

const knownPaths = () => [
  "/",
  "/contact",
  "/about",
  "/how-it-works",
  "/partners",
  "/funding-advisor",
  "/lenders",
  "/blog",
  "/guides",
  "/eligibility-guide",
  "/glossary",
  "/faqs",
  "/legal",
  "/business-loan-calculator",
  "/invoice-finance-calculator",
  "/asset-finance-calculator",
  ...services.map((s) => `/${s.slug}`),
  ...guides.map((g) => `/guides/${g.slug}`),
];

const blank = (path = ""): Row => ({
  path,
  title: "",
  description: "",
  og_image_url: "",
  noindex: false,
});

export function SeoPanel() {
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState<Row | null>(null);
  const [creating, setCreating] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [listMsg, setListMsg] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  async function load() {
    const data = await adminList<Row>("seo");
    setRows(Object.fromEntries(((data ?? []) as Row[]).map((r) => [r.path, r])));
  }
  useEffect(() => {
    void load();
  }, []);

  const paths = useMemo(() => {
    const all = [...new Set([...knownPaths(), ...Object.keys(rows)])].sort((a, b) =>
      a.localeCompare(b),
    );
    const needle = q.trim().toLowerCase();
    return all
      .filter((p) => p.includes(needle))
      .filter((p) =>
        filter === "custom" ? Boolean(rows[p]) : filter === "default" ? !rows[p] : true,
      );
  }, [rows, q, filter]);

  const pager = usePagination(paths, { perPage: 10, resetKey: `${q}|${filter}` });

  const editorOpen = editing !== null;
  useEffect(() => {
    if (editorOpen) formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [editorOpen]);

  function startCreate() {
    setEditing(blank());
    setCreating(true);
    setMsg(null);
    setListMsg(null);
  }

  function startEdit(path: string) {
    setEditing(rows[path] ?? blank(path));
    setCreating(false);
    setMsg(null);
    setListMsg(null);
  }

  function closeEditor() {
    setEditing(null);
    setCreating(false);
    setMsg(null);
  }

  async function save() {
    if (!editing) return;
    const path = editing.path.trim();
    if (!path.startsWith("/") || /\s/.test(path)) {
      setMsg("The path must start with / and contain no spaces (for example /my-page).");
      return;
    }
    try {
      await authApi.admin("/seo", {
        method: "PUT",
        body: JSON.stringify({
          ...editing,
          path,
          title: editing.title || null,
          description: editing.description || null,
          og_image_url: editing.og_image_url || null,
        }),
      });
      setListMsg(`Saved SEO for ${path}.`);
      setEditing(null);
      setCreating(false);
      setMsg(null);
      void load();
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not save SEO settings.");
    }
  }

  async function reset(path: string) {
    if (!confirm(`Reset SEO for ${path} to the default?`)) return;
    await authApi.admin("/seo", { method: "DELETE", body: JSON.stringify({ path }) });
    setListMsg(`Reset ${path} to default.`);
    if (editing?.path === path) setEditing(null);
    void load();
  }

  const columns: Column<string>[] = [
    {
      key: "path",
      header: "Path",
      cell: (p) => (
        <div className="min-w-0">
          <p className="truncate font-mono text-sm font-semibold">{p}</p>
          <p className="truncate text-xs text-muted-foreground">
            {rows[p]?.description || "Using the built-in title and description"}
          </p>
        </div>
      ),
    },
    {
      key: "title",
      header: "SEO title",
      cell: (p) => (
        <span className="block max-w-[22rem] truncate text-muted-foreground">
          {rows[p]?.title || "—"}
        </span>
      ),
      className: "hidden lg:table-cell",
      headClassName: "hidden lg:table-cell",
    },
    {
      key: "status",
      header: "Status",
      cell: (p) => (
        <div className="flex flex-wrap gap-1.5">
          {rows[p] ? <Badge tone="info">Custom</Badge> : <Badge tone="neutral">Default</Badge>}
          {rows[p]?.noindex && <Badge tone="warning">No-index</Badge>}
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      headClassName: "text-right",
      className: "text-right",
      cell: (p) => (
        <div className="flex items-center justify-end gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={() => startEdit(p)}
            className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold hover:bg-secondary"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
          </button>
          {rows[p] && (
            <button
              type="button"
              onClick={() => void reset(p)}
              aria-label={`Reset ${p}`}
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold text-muted-foreground hover:text-destructive"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Search engine metadata"
          description={`${Object.keys(rows).length} customised paths · ${
            [...new Set([...knownPaths(), ...Object.keys(rows)])].length
          } tracked pages`}
          actions={
            editing ? (
              <div className="flex flex-wrap items-center gap-2">
                {editing.noindex ? (
                  <Badge tone="warning">Hidden from search</Badge>
                ) : (
                  <Badge tone="success">Indexable</Badge>
                )}
                <button
                  type="button"
                  onClick={closeEditor}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold hover:bg-secondary"
                >
                  <X className="h-4 w-4" aria-hidden="true" /> Back to all
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={startCreate}
                className="btn-primary !px-3 !py-1.5 text-sm"
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Add new
              </button>
            )
          }
        />

        {!editing && (
          <>
            <Toolbar>
              <SearchInput
                value={q}
                onChange={setQ}
                placeholder="Filter paths… (e.g. /blog or /business-loans)"
              />
              <FilterSelect
                label="Show"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: "all", label: "All paths" },
                  { value: "custom", label: "Customised only" },
                  { value: "default", label: "Using defaults" },
                ]}
              />
            </Toolbar>

            {listMsg && (
              <p role="status" className="mx-4 mb-3 rounded-lg bg-secondary px-3 py-2 text-sm">
                {listMsg}
              </p>
            )}
          </>
        )}

        {editing && (
          <div ref={formRef} className="scroll-mt-24 border-y bg-secondary/25">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b px-5 py-4">
              <div className="min-w-0">
                <h3 className="font-display text-lg font-semibold">
                  {creating ? "Add SEO override" : `Edit SEO for ${editing.path}`}
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Leave the title and description blank to fall back to the built-in defaults.
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditor}
                className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-sm font-semibold hover:bg-secondary"
              >
                <X className="h-4 w-4" aria-hidden="true" /> Close
              </button>
            </div>

            <div className="space-y-4 p-5">
              {msg && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                >
                  {msg}
                </p>
              )}
              <Field label="Path *">
                <input
                  className={`${input} font-mono`}
                  value={editing.path}
                  disabled={!creating}
                  onChange={(e) => setEditing({ ...editing, path: e.target.value })}
                  placeholder="/my-page"
                />
              </Field>
              <div className="grid gap-4 md:grid-cols-2">
                <Field
                  label={
                    <span className="flex justify-between gap-2">
                      <span>SEO title</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        {(editing.title ?? "").length}/60
                      </span>
                    </span>
                  }
                >
                  <input
                    className={input}
                    value={editing.title ?? ""}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder="Leave blank to use the default"
                  />
                </Field>
                <Field label="Social share image URL (https://…)">
                  <input
                    className={input}
                    value={editing.og_image_url ?? ""}
                    onChange={(e) => setEditing({ ...editing, og_image_url: e.target.value })}
                  />
                </Field>
                <Field
                  label={
                    <span className="flex justify-between gap-2">
                      <span>Meta description</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        {(editing.description ?? "").length}/160
                      </span>
                    </span>
                  }
                  className="md:col-span-2"
                >
                  <textarea
                    rows={3}
                    className={input}
                    value={editing.description ?? ""}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  />
                </Field>
              </div>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={editing.noindex}
                  onChange={(e) => setEditing({ ...editing, noindex: e.target.checked })}
                />
                Hide this page from search engines
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t px-5 py-4">
              <button onClick={() => void save()} className="btn-primary !py-2">
                Save
              </button>
              <button
                type="button"
                onClick={closeEditor}
                className="rounded-full border bg-card px-4 py-2 text-sm font-semibold hover:bg-secondary"
              >
                Cancel
              </button>
              {!creating && rows[editing.path] && (
                <button
                  type="button"
                  onClick={() => void reset(editing.path)}
                  className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold text-destructive"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset to default
                </button>
              )}
            </div>
          </div>
        )}

        {!editing && (
          <>
            <DataTable
              columns={columns}
              rows={pager.visible}
              getKey={(p) => p}
              empty="No paths match this filter. Try a different search, or add a new override."
              minWidth="min-w-[720px]"
            />
            <Pagination pager={pager} label="paths" />
          </>
        )}
      </Card>

      <p className="text-xs text-muted-foreground">
        Blog posts and CMS pages also have their own SEO fields in their editors; overrides here
        apply site-wide to the chosen path.
      </p>
    </div>
  );
}
