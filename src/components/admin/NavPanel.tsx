import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { adminDelete, adminList, adminSave } from "@/integrations/api/admin.api";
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
  id: string;
  menu: string;
  section: string | null;
  label: string;
  href: string;
  sort_order: number;
  visible: boolean;
  visible_in_footer: boolean;
};

const cellInput = "w-full min-w-[8rem] rounded-lg border bg-background px-2 py-1.5 text-sm";

export function NavPanel() {
  const [rows, setRows] = useState<Row[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [listMsg, setListMsg] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState("all");
  const [visibility, setVisibility] = useState("all");
  const [draft, setDraft] = useState<Row | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  async function load(): Promise<Row[]> {
    const data = await adminList<Row>("navigation");
    const list = ((data ?? []) as Row[]).map((row) => ({
      ...row,
      visible: Boolean(row.visible),
      visible_in_footer: Boolean(row.visible_in_footer),
    }));
    setRows(list);
    return list;
  }
  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    if (draft) formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [draft]);

  const update = (id: string, patch: Partial<Row>) =>
    setRows((r) => r.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  async function saveRow(r: Row) {
    try {
      await adminSave(
        "navigation",
        {
          menu: r.menu,
          section: r.section || null,
          label: r.label,
          href: r.href,
          sort_order: r.sort_order,
          visible: r.visible,
          visible_in_footer: r.visible_in_footer,
        },
        r.id,
      );
      setListMsg(`Saved “${r.label}”.`);
      setMsg(null);
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not save menu item.");
    }
  }

  async function remove(id: string) {
    const row = rows.find((r) => r.id === id);
    if (!confirm(`Remove “${row?.label ?? "this item"}” from the menu?`)) return;
    try {
      await adminDelete("navigation", id);
      setListMsg(`Deleted “${row?.label ?? "menu item"}”.`);
      setRows((r) => r.filter((x) => x.id !== id));
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not delete menu item.");
    }
  }

  function startNew() {
    const max = Math.max(0, ...rows.map((r) => r.sort_order));
    setDraft({
      id: "",
      menu: "Resources",
      section: "",
      label: "",
      href: "/",
      sort_order: max + 1,
      visible: true,
      visible_in_footer: false,
    });
    setMsg(null);
    setListMsg(null);
    setHighlightId(null);
  }

  function cancelNew() {
    setDraft(null);
    setMsg(null);
  }

  async function createItem() {
    if (!draft) return;
    const label = draft.label.trim();
    const menuName = draft.menu.trim();
    const href = draft.href.trim();
    if (!label) {
      setMsg("A label is required — it is the text visitors see in the menu.");
      return;
    }
    if (!menuName) {
      setMsg("A menu is required — it becomes the dropdown name.");
      return;
    }
    if (!href) {
      setMsg("A link is required, for example /contact or https://example.com.");
      return;
    }
    try {
      const created = await adminSave<Row>("navigation", {
        menu: menuName,
        section: draft.section?.trim() || null,
        label,
        href,
        sort_order: Number(draft.sort_order) || 0,
        visible: draft.visible,
        visible_in_footer: draft.visible_in_footer,
      });
      const savedLabel = created?.label ?? label;
      const savedMenu = created?.menu ?? menuName;
      const createdId = created?.id ?? "";
      setDraft(null);
      setMsg(null);
      setListMsg(`Added “${savedLabel}” to ${savedMenu}.`);
      setQ("");
      setMenu("all");
      setVisibility("all");
      const list = await load();
      const sorted = [...list].sort((a, b) => a.sort_order - b.sort_order);
      const index = sorted.findIndex((r) => r.id === createdId);
      if (index >= 0) pager.setPage(Math.floor(index / pager.perPage) + 1);
      setHighlightId(createdId || null);
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not add the menu item.");
    }
  }

  const menus = useMemo(
    () => [...new Set(rows.map((r) => r.menu))].sort((a, b) => a.localeCompare(b)),
    [rows],
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return [...rows]
      .filter((r) => (menu === "all" ? true : r.menu === menu))
      .filter((r) =>
        visibility === "all" ? true : visibility === "visible" ? r.visible : !r.visible,
      )
      .filter((r) => {
        if (!needle) return true;
        return [r.label, r.href, r.menu, r.section]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(needle));
      })
      .sort((a, b) => a.sort_order - b.sort_order);
  }, [rows, q, menu, visibility]);

  const pager = usePagination(filtered, { perPage: 10, resetKey: `${q}|${menu}|${visibility}` });

  const columns: Column<Row>[] = [
    {
      key: "order",
      header: "Order",
      headClassName: "w-24",
      cell: (r) => (
        <input
          type="number"
          aria-label={`Display order for ${r.label}`}
          className={`${cellInput} min-w-0 w-20`}
          value={r.sort_order}
          onChange={(e) => update(r.id, { sort_order: Number(e.target.value) })}
        />
      ),
    },
    {
      key: "menu",
      header: "Menu",
      cell: (r) => (
        <input
          aria-label={`Menu for ${r.label}`}
          className={cellInput}
          value={r.menu}
          onChange={(e) => update(r.id, { menu: e.target.value })}
        />
      ),
    },
    {
      key: "section",
      header: "Column",
      cell: (r) => (
        <input
          aria-label={`Column for ${r.label}`}
          className={cellInput}
          value={r.section ?? ""}
          onChange={(e) => update(r.id, { section: e.target.value })}
        />
      ),
    },
    {
      key: "label",
      header: "Label",
      cell: (r) => (
        <input
          aria-label="Link label"
          className={cellInput}
          value={r.label}
          onChange={(e) => update(r.id, { label: e.target.value })}
        />
      ),
    },
    {
      key: "href",
      header: "Link",
      cell: (r) => (
        <input
          aria-label={`URL for ${r.label}`}
          className={`${cellInput} min-w-[11rem]`}
          value={r.href}
          onChange={(e) => update(r.id, { href: e.target.value })}
        />
      ),
    },
    {
      key: "visible",
      header: "Visible",
      headClassName: "text-center",
      className: "text-center",
      cell: (r) => (
        <input
          type="checkbox"
          aria-label={`Visible: ${r.label}`}
          checked={r.visible}
          onChange={(e) => update(r.id, { visible: e.target.checked })}
        />
      ),
    },
    {
      key: "visible_in_footer",
      header: "In footer",
      headClassName: "text-center",
      className: "text-center",
      cell: (r) => (
        <input
          type="checkbox"
          aria-label={`Visible in footer: ${r.label}`}
          checked={r.visible_in_footer}
          onChange={(e) => update(r.id, { visible_in_footer: e.target.checked })}
        />
      ),
    },
    {
      key: "actions",
      header: "",
      cell: (r) => (
        <div className="flex gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={() => void saveRow(r)}
            className="rounded-full border px-3 py-1 text-sm font-semibold hover:bg-secondary"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => void remove(r.id)}
            className="rounded-full border px-3 py-1 text-sm font-semibold text-destructive hover:bg-secondary"
          >
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Navigation menu"
          description={`${rows.length} items · ${rows.filter((r) => r.visible).length} visible · ${rows.filter((r) => r.visible_in_footer).length} in footer. Top-level Menu names become dropdowns; items with a Column appear as mega-menu columns.`}
          actions={
            draft ? (
              <button
                type="button"
                onClick={cancelNew}
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold hover:bg-secondary"
              >
                <X className="h-4 w-4" aria-hidden="true" /> Back to all
              </button>
            ) : (
              <button
                type="button"
                onClick={startNew}
                className="btn-primary !px-3 !py-1.5 text-sm"
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Add item
              </button>
            )
          }
        />

        <Toolbar>
          <SearchInput
            value={q}
            onChange={setQ}
            placeholder="Search menu items by label, URL or column"
          />
          <FilterSelect
            label="Menu"
            value={menu}
            onChange={setMenu}
            options={[
              { value: "all", label: "All menus" },
              ...menus.map((m) => ({ value: m, label: m })),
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
          <Badge tone="neutral">{filtered.length} items</Badge>
        </Toolbar>

        {msg && (
          <p
            role="alert"
            className="mx-4 mb-3 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
          >
            {msg}
          </p>
        )}

        {draft && (
          <div ref={formRef} className="scroll-mt-24 border-y bg-secondary/25">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b px-5 py-4">
              <div className="min-w-0">
                <h3 className="font-display text-lg font-semibold">Add menu item</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Nothing is added until you save. The item appears in the menu within a minute.
                </p>
              </div>
              <button
                type="button"
                onClick={cancelNew}
                className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-sm font-semibold hover:bg-secondary"
              >
                <X className="h-4 w-4" aria-hidden="true" /> Close
              </button>
            </div>

            <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
              <Field label="Label *">
                <input
                  className={inputCls}
                  value={draft.label}
                  onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                  placeholder="e.g. Invoice finance"
                />
              </Field>
              <Field label="Menu * (top-level dropdown)">
                <input
                  className={inputCls}
                  value={draft.menu}
                  onChange={(e) => setDraft({ ...draft, menu: e.target.value })}
                  placeholder="Resources"
                />
              </Field>
              <Field label="Column (optional)">
                <input
                  className={inputCls}
                  value={draft.section ?? ""}
                  onChange={(e) => setDraft({ ...draft, section: e.target.value })}
                  placeholder="Leave blank for a simple item"
                />
              </Field>
              <Field label="Link *">
                <input
                  className={inputCls}
                  value={draft.href}
                  onChange={(e) => setDraft({ ...draft, href: e.target.value })}
                  placeholder="/invoice-finance or https://…"
                />
              </Field>
              <Field label="Order">
                <input
                  type="number"
                  className={inputCls}
                  value={draft.sort_order}
                  onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) })}
                />
              </Field>
              <div className="flex flex-wrap items-center gap-4 pb-2">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={draft.visible}
                    onChange={(e) => setDraft({ ...draft, visible: e.target.checked })}
                  />
                  Visible on site
                </label>
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={draft.visible_in_footer}
                    onChange={(e) => setDraft({ ...draft, visible_in_footer: e.target.checked })}
                  />
                  Visible in footer
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t px-5 py-4">
              <button onClick={() => void createItem()} className="btn-primary !py-2">
                Save item
              </button>
              <button
                type="button"
                onClick={cancelNew}
                className="rounded-full border bg-card px-4 py-2 text-sm font-semibold hover:bg-secondary"
              >
                Cancel
              </button>
              <p className="text-xs text-muted-foreground">
                Cancel discards this item without saving.
              </p>
            </div>
          </div>
        )}

        {listMsg && (
          <p role="status" className="mx-4 mt-3 rounded-lg bg-secondary px-3 py-2 text-sm">
            {listMsg}
          </p>
        )}

        <DataTable
          columns={columns}
          rows={pager.visible}
          getKey={(r) => r.id}
          empty={
            rows.length
              ? "No menu items match these filters."
              : "No menu items yet. Use Add item to create the first link."
          }
          minWidth="min-w-[980px]"
          rowClassName={(r) => (r.id === highlightId ? "bg-accent/15" : "")}
        />
        <Pagination pager={pager} label="menu items" />
      </Card>

      <p className="text-xs text-muted-foreground">
        Tip: order controls the sequence inside each dropdown. Use the Visibility checkbox to hide a
        link without deleting it, and “In footer” to include it in the footer navigation. Footer
        links are grouped by Column, then Menu.
      </p>
    </div>
  );
}
