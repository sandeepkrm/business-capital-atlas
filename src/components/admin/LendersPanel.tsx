import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { adminDelete, adminList, adminSave } from "@/integrations/api/admin.api";
import { services } from "@/lib/services";
import { uploadMedia } from "@/integrations/api/media.api";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  Field,
  FilterSelect,
  Pagination,
  SearchInput,
  inputCls,
  usePagination,
} from "./ui";

type Row = {
  id?: string;
  name: string;
  logo_url: string | null;
  description: string | null;
  products: string[];
  rate_from: string | null;
  min_amount: string | null;
  max_amount: string | null;
  term: string | null;
  speed: string | null;
  apply_url: string | null;
  featured: boolean;
  visible: boolean;
  sort_order: number;
  source_url: string | null;
  checked_at: string | null;
  relationship: string;
};

const input = inputCls;

const empty: Row = {
  name: "",
  logo_url: "",
  description: "",
  products: [],
  rate_from: "",
  min_amount: "",
  max_amount: "",
  term: "",
  speed: "",
  apply_url: "",
  featured: false,
  visible: true,
  sort_order: 0,
  source_url: "",
  checked_at: null,
  relationship: "unconfirmed",
};

const relationshipLabel: Record<string, string> = {
  unconfirmed: "Unconfirmed",
  public_listing: "Public information",
  partner: "Confirmed partner",
};

export function LendersPanel() {
  const [rows, setRows] = useState<Row[]>([]);
  const [edit, setEdit] = useState<Row | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [relationship, setRelationship] = useState("all");
  const [visibility, setVisibility] = useState("all");
  const [sort, setSort] = useState("order");

  async function load() {
    const data = await adminList<Row>("lenders");
    setRows((data ?? []) as Row[]);
  }
  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return [...rows]
      .filter((r) => (relationship === "all" ? true : r.relationship === relationship))
      .filter((r) =>
        visibility === "all" ? true : visibility === "visible" ? r.visible : !r.visible,
      )
      .filter((r) => {
        if (!needle) return true;
        return [r.name, r.description, r.rate_from, r.term]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(needle));
      })
      .sort((a, b) =>
        sort === "name" ? a.name.localeCompare(b.name) : a.sort_order - b.sort_order,
      );
  }, [rows, q, relationship, visibility, sort]);

  const pager = usePagination(filtered, {
    perPage: 10,
    resetKey: `${q}|${relationship}|${visibility}|${sort}`,
  });

  async function save() {
    if (!edit) return;
    if (!edit.name.trim()) {
      setMsg("Lender name is required.");
      return;
    }
    if (edit.apply_url && !/^https:\/\//.test(edit.apply_url)) {
      setMsg("Application link must start with https://");
      return;
    }
    const row = { ...edit };
    for (const k of [
      "logo_url",
      "description",
      "rate_from",
      "min_amount",
      "max_amount",
      "term",
      "speed",
      "apply_url",
      "source_url",
      "checked_at",
    ] as const)
      if (!row[k]) row[k] = null;
    try {
      const data = await adminSave<Row>(
        "lenders",
        row as unknown as Record<string, unknown>,
        row.id,
      );
      setEdit(data);
      setMsg("Saved.");
      void load();
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not save lender.");
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this lender?")) return;
    await adminDelete("lenders", id);
    setEdit(null);
    void load();
  }

  async function onLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f || !edit) return;
    try {
      setEdit({ ...edit, logo_url: await uploadMedia(f) });
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Upload failed");
    }
  }

  const toggle = (slug: string) =>
    edit &&
    setEdit({
      ...edit,
      products: edit.products.includes(slug)
        ? edit.products.filter((p) => p !== slug)
        : [...edit.products, slug],
    });

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Card className="flex max-h-[82vh] flex-col self-start">
        <CardHeader
          title="Lenders"
          description={`${rows.length} lenders · ${rows.filter((r) => r.visible).length} visible on site`}
          actions={
            <button
              type="button"
              onClick={() => {
                setEdit({ ...empty, sort_order: rows.length });
                setMsg(null);
              }}
              className="btn-primary !px-3 !py-1.5 text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> New
            </button>
          }
        />
        <div className="space-y-3 border-b p-4">
          <SearchInput value={q} onChange={setQ} placeholder="Search lenders by name or rate" />
          <div className="grid grid-cols-2 gap-3">
            <FilterSelect
              label="Relationship"
              value={relationship}
              onChange={setRelationship}
              options={[
                { value: "all", label: "All" },
                { value: "unconfirmed", label: "Unconfirmed" },
                { value: "public_listing", label: "Public listing" },
                { value: "partner", label: "Partner" },
              ]}
            />
            <FilterSelect
              label="Visibility"
              value={visibility}
              onChange={setVisibility}
              options={[
                { value: "all", label: "All" },
                { value: "visible", label: "Visible" },
                { value: "hidden", label: "Hidden" },
              ]}
            />
          </div>
          <FilterSelect
            label="Sort"
            value={sort}
            onChange={setSort}
            options={[
              { value: "order", label: "Display order" },
              { value: "name", label: "Name A–Z" },
            ]}
          />
        </div>
        <ul className="flex-1 divide-y overflow-y-auto text-sm">
          {pager.visible.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => {
                  setEdit(r);
                  setMsg(null);
                }}
                aria-current={edit?.id === r.id ? "true" : undefined}
                className={`block w-full p-3 text-left transition hover:bg-secondary/60 ${
                  edit?.id === r.id ? "bg-secondary" : ""
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {r.name || "(unnamed)"}
                  </span>
                  {!r.visible && <Badge tone="neutral">Hidden</Badge>}
                </span>
                <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <span>
                    {r.products.length} product{r.products.length === 1 ? "" : "s"}
                  </span>
                  {r.relationship === "partner" && <Badge tone="success">Partner</Badge>}
                  {r.featured && <Badge tone="info">Featured</Badge>}
                </span>
              </button>
            </li>
          ))}
          {!pager.visible.length && (
            <li className="p-6 text-sm text-muted-foreground">
              {rows.length ? "No lenders match these filters." : "No lenders yet."}
            </li>
          )}
        </ul>
        <Pagination pager={pager} label="lenders" />
      </Card>

      {edit ? (
        <Card>
          <CardHeader
            title={edit.id ? "Edit lender" : "New lender"}
            description="Figures you enter here appear on the matching loan pages, with provenance kept intact."
            actions={
              <div className="flex items-center gap-2">
                <Badge tone={edit.visible ? "success" : "neutral"}>
                  {edit.visible ? "Visible" : "Hidden"}
                </Badge>
                <Badge tone={edit.relationship === "partner" ? "success" : "info"}>
                  {relationshipLabel[edit.relationship] ?? edit.relationship}
                </Badge>
              </div>
            }
          />
          <div className="space-y-6 p-5">
            {msg && (
              <p role="status" className="rounded-lg bg-secondary px-3 py-2 text-sm">
                {msg}
              </p>
            )}

            <section className="grid gap-4 md:grid-cols-2">
              <Field label="Lender name *">
                <input
                  className={input}
                  value={edit.name}
                  onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                />
              </Field>
              <div className="text-sm font-medium">
                <span className="mb-1 block">Logo</span>
                <div className="flex items-center gap-3">
                  {edit.logo_url && (
                    <img
                      src={edit.logo_url}
                      alt=""
                      className="h-10 w-10 rounded-lg object-contain"
                    />
                  )}
                  <label className="cursor-pointer rounded-full border px-3 py-1.5 font-semibold hover:bg-secondary">
                    Upload
                    <input type="file" accept="image/*" className="hidden" onChange={onLogo} />
                  </label>
                </div>
              </div>
              <Field label="Short description" className="md:col-span-2">
                <textarea
                  rows={2}
                  className={input}
                  value={edit.description ?? ""}
                  onChange={(e) => setEdit({ ...edit, description: e.target.value })}
                />
              </Field>
            </section>

            <section>
              <h3 className="mb-3 text-sm font-semibold">Figures shown on the site</h3>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label='Rates from (e.g. "From 6.9% APR")'>
                  <input
                    className={input}
                    value={edit.rate_from ?? ""}
                    onChange={(e) => setEdit({ ...edit, rate_from: e.target.value })}
                  />
                </Field>
                <Field label='Terms (e.g. "3–60 months")'>
                  <input
                    className={input}
                    value={edit.term ?? ""}
                    onChange={(e) => setEdit({ ...edit, term: e.target.value })}
                  />
                </Field>
                <Field label="Minimum amount">
                  <input
                    className={input}
                    value={edit.min_amount ?? ""}
                    onChange={(e) => setEdit({ ...edit, min_amount: e.target.value })}
                  />
                </Field>
                <Field label="Maximum amount">
                  <input
                    className={input}
                    value={edit.max_amount ?? ""}
                    onChange={(e) => setEdit({ ...edit, max_amount: e.target.value })}
                  />
                </Field>
                <Field label="Typical speed">
                  <input
                    className={input}
                    value={edit.speed ?? ""}
                    onChange={(e) => setEdit({ ...edit, speed: e.target.value })}
                  />
                </Field>
                <Field label="Figures last checked">
                  <input
                    type="date"
                    className={input}
                    value={edit.checked_at ?? ""}
                    onChange={(e) => setEdit({ ...edit, checked_at: e.target.value })}
                  />
                </Field>
                <Field label="Application link (https://)">
                  <input
                    className={input}
                    value={edit.apply_url ?? ""}
                    onChange={(e) => setEdit({ ...edit, apply_url: e.target.value })}
                  />
                </Field>
                <Field label="Official source URL">
                  <input
                    type="url"
                    className={input}
                    value={edit.source_url ?? ""}
                    onChange={(e) => setEdit({ ...edit, source_url: e.target.value })}
                  />
                </Field>
              </div>
            </section>

            <section>
              <h3 className="mb-3 text-sm font-semibold">Classification & display</h3>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Relationship">
                  <select
                    className={input}
                    value={edit.relationship}
                    onChange={(e) => setEdit({ ...edit, relationship: e.target.value })}
                  >
                    <option value="unconfirmed">Unconfirmed</option>
                    <option value="public_listing">Public information listing</option>
                    <option value="partner">Confirmed partner</option>
                  </select>
                </Field>
                <Field label="Display order">
                  <input
                    type="number"
                    className={input}
                    value={edit.sort_order}
                    onChange={(e) => setEdit({ ...edit, sort_order: Number(e.target.value) })}
                  />
                </Field>
              </div>
              <div className="mt-4 flex flex-wrap items-end gap-5 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={edit.featured}
                    onChange={(e) => setEdit({ ...edit, featured: e.target.checked })}
                  />
                  Featured
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={edit.visible}
                    onChange={(e) => setEdit({ ...edit, visible: e.target.checked })}
                  />
                  Visible on site
                </label>
              </div>
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold">Show on these loan pages</h3>
              <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {services.map((s) => (
                  <label key={s.slug} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={edit.products.includes(s.slug)}
                      onChange={() => toggle(s.slug)}
                    />
                    {s.name}
                  </label>
                ))}
              </div>
            </section>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t p-4">
            <button onClick={() => void save()} className="btn-primary !py-2">
              Save
            </button>
            {edit.id && (
              <button
                type="button"
                onClick={() => void remove(edit.id!)}
                className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold text-destructive"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
              </button>
            )}
          </div>
        </Card>
      ) : (
        <Card className="self-start">
          <EmptyState
            title="Select a lender or add a new one"
            description="Rates and terms you enter appear on the matching loan pages, keeping public figures sourced and checkable."
            action={
              <button
                type="button"
                onClick={() => setEdit({ ...empty, sort_order: rows.length })}
                className="btn-primary !py-2"
              >
                New lender
              </button>
            }
          />
        </Card>
      )}
    </div>
  );
}
