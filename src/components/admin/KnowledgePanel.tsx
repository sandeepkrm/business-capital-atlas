import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { adminDelete, adminList, adminSave } from "@/integrations/api/admin.api";
import { field } from "@/components/EnquiryForm";
import {
  Badge,
  Card,
  CardHeader,
  DataTable,
  FilterSelect,
  Pagination,
  SearchInput,
  Toolbar,
  inputCls,
  usePagination,
  type Column,
} from "./ui";

type K = { id: string; kind: string; title: string; content: string; active: boolean };

const kindLabel: Record<string, string> = {
  faq: "FAQ / answer",
  settings: "Bot behaviour",
  guide: "Guide notes",
};

function KnowledgeEditor({
  row,
  onSave,
  onDelete,
}: {
  row: K;
  onSave: (row: K) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState({
    title: row.title,
    content: row.content,
    active: row.active,
  });
  const [busy, setBusy] = useState(false);

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge tone="info">{kindLabel[row.kind] ?? row.kind}</Badge>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={draft.active}
            onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
          />
          Active
        </label>
      </div>
      <label className="block text-sm font-medium">
        Title or question
        <input
          className={`${inputCls} mt-1`}
          value={draft.title}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
        />
      </label>
      <label className="block text-sm font-medium">
        Answer or instructions
        <textarea
          rows={4}
          className={`${inputCls} mt-1`}
          value={draft.content}
          onChange={(e) => setDraft({ ...draft, content: e.target.value })}
        />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy || !draft.title.trim() || !draft.content.trim()}
          onClick={async () => {
            setBusy(true);
            await onSave({ ...row, ...draft });
            setBusy(false);
          }}
          className="btn-primary !px-4 !py-1.5 text-sm"
        >
          Save changes
        </button>
        <button
          type="button"
          onClick={() => void onDelete(row.id)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-destructive"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete entry
        </button>
      </div>
    </div>
  );
}

export function KnowledgePanel() {
  const [rows, setRows] = useState<K[]>([]);
  const [draft, setDraft] = useState({ kind: "faq", title: "", content: "" });
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("all");
  const [status, setStatus] = useState("all");
  const [open, setOpen] = useState<string | null>(null);

  const load = () => adminList<K>("knowledge").then((data) => setRows((data ?? []) as K[]));
  useEffect(() => {
    void load();
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.title.trim() || !draft.content.trim()) return;
    await adminSave("knowledge", { ...draft, active: true });
    setDraft({ kind: "faq", title: "", content: "" });
    void load();
  }
  async function update(r: K) {
    await adminSave("knowledge", { title: r.title, content: r.content, active: r.active }, r.id);
    void load();
  }
  async function remove(id: string) {
    if (!confirm("Delete this entry?")) return;
    await adminDelete("knowledge", id);
    setOpen((current) => (current === id ? null : current));
    void load();
  }

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return [...rows]
      .filter((r) => (kind === "all" ? true : r.kind === kind))
      .filter((r) => (status === "all" ? true : status === "active" ? r.active : !r.active))
      .filter((r) => {
        if (!needle) return true;
        return [r.title, r.content].some((v) => v.toLowerCase().includes(needle));
      })
      .sort((a, b) => Number(b.active) - Number(a.active) || a.title.localeCompare(b.title));
  }, [rows, q, kind, status]);

  const pager = usePagination(filtered, { perPage: 10, resetKey: `${q}|${kind}|${status}` });

  const columns: Column<K>[] = [
    {
      key: "kind",
      header: "Type",
      cell: (r) => (
        <Badge tone={r.kind === "settings" ? "warning" : "info"}>
          {kindLabel[r.kind] ?? r.kind}
        </Badge>
      ),
    },
    {
      key: "title",
      header: "Title",
      cell: (r) => (
        <div className="min-w-0 max-w-[28rem]">
          <p className="truncate font-semibold">{r.title || "(untitled)"}</p>
          <p className="truncate text-xs text-muted-foreground">{r.content}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge tone={r.active ? "success" : "neutral"}>{r.active ? "Active" : "Inactive"}</Badge>
      ),
    },
    {
      key: "actions",
      header: "",
      headClassName: "w-28",
      cell: (r) => (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setOpen(open === r.id ? null : r.id)}
            aria-expanded={open === r.id}
            className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold hover:bg-secondary"
          >
            Edit
            <ChevronDown
              className={`h-3.5 w-3.5 transition ${open === r.id ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={() => void remove(r.id)}
            aria-label={`Delete ${r.title}`}
            className="grid h-8 w-8 place-items-center rounded-lg border text-destructive hover:bg-secondary"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Funding Knowledge Hub"
          description={`Teach FundingMate AI. “Bot behaviour” entries set tone and rules; FAQs and approved answers are facts it should use. Changes apply to the next message.`}
          actions={<Badge tone="success">{rows.filter((r) => r.active).length} active</Badge>}
        />
        <form onSubmit={add} className="grid gap-3 p-5 md:grid-cols-2">
          <label className="block text-sm font-medium">
            Entry type
            <select
              value={draft.kind}
              onChange={(e) => setDraft({ ...draft, kind: e.target.value })}
              className={`${inputCls} mt-1`}
            >
              <option value="faq">FAQ / approved answer</option>
              <option value="settings">Bot behaviour</option>
              <option value="guide">Funding guide / notes</option>
            </select>
          </label>
          <label className="block text-sm font-medium">
            Title or question
            <input
              placeholder="e.g. Do you offer invoice finance?"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className={`${inputCls} mt-1`}
            />
          </label>
          <label className="block text-sm font-medium md:col-span-2">
            Answer or instructions
            <textarea
              rows={4}
              placeholder="Write the approved answer, or the behaviour instruction."
              value={draft.content}
              onChange={(e) => setDraft({ ...draft, content: e.target.value })}
              className={`${field} mt-1`}
            />
          </label>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={!draft.title.trim() || !draft.content.trim()}
              className="btn-primary !px-4 !py-2 text-sm disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Add to knowledge
            </button>
          </div>
        </form>
      </Card>

      <Card>
        <CardHeader
          title="Knowledge entries"
          description={`${rows.length} entries in total. Search, filter and edit without leaving the table.`}
        />
        <Toolbar>
          <SearchInput
            value={q}
            onChange={setQ}
            placeholder="Search knowledge by title or answer"
          />
          <FilterSelect
            label="Type"
            value={kind}
            onChange={setKind}
            options={[
              { value: "all", label: "All types" },
              { value: "faq", label: "FAQ / answers" },
              { value: "settings", label: "Bot behaviour" },
              { value: "guide", label: "Guide notes" },
            ]}
          />
          <FilterSelect
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All" },
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
            ]}
          />
        </Toolbar>
        <DataTable
          columns={columns}
          rows={pager.visible}
          getKey={(r) => r.id}
          empty={
            rows.length
              ? "No entries match these filters."
              : "No knowledge entries yet. Add the first above."
          }
          minWidth="min-w-[680px]"
          isExpanded={(r) => open === r.id}
          renderDetails={(r) => (
            <KnowledgeEditor key={r.id} row={r} onSave={update} onDelete={remove} />
          )}
        />
        <Pagination pager={pager} label="entries" />
      </Card>
    </div>
  );
}
