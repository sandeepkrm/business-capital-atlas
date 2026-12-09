import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, Download } from "lucide-react";
import { adminList, adminSave } from "@/integrations/api/admin.api";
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
  statusLabel,
  statusTone,
  usePagination,
  type Column,
} from "./ui";

type Table = "enquiries" | "partner_applications";
type Row = {
  id: string;
  full_name: string;
  company: string | null;
  email: string;
  created_at: string;
  status: string;
  funding_purpose?: string | null;
  partner_type?: string | null;
  amount?: string | null;
  [k: string]: unknown;
};

const statuses = ["new", "contacted", "in progress", "closed"];

const when = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
};

export function LeadsPanel({ table }: { table: Table }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [sort, setSort] = useState("newest");

  const resource = table === "partner_applications" ? "partner-applications" : table;
  const isPartner = table === "partner_applications";

  const load = useCallback(async () => {
    try {
      setRows((await adminList<Row>(resource)) as Row[]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load records.");
    }
  }, [resource]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => {
      void load();
    }, 8000);
    return () => window.clearInterval(timer);
  }, [load]);

  async function setRowStatus(id: string, next: string) {
    try {
      await adminSave(resource, { status: next }, id);
      setRows((r) => r.map((x) => (x.id === id ? { ...x, status: next } : x)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status.");
    }
  }

  const types = useMemo(() => {
    const key = isPartner ? "partner_type" : "funding_purpose";
    const values = new Set<string>();
    for (const r of rows) {
      const v = r[key];
      if (typeof v === "string" && v.trim()) values.add(v);
    }
    return [...values].sort((a, b) => a.localeCompare(b));
  }, [rows, isPartner]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const key = isPartner ? "partner_type" : "funding_purpose";
    return rows
      .filter((r) => {
        if (status !== "all" && r.status !== status) return false;
        if (type !== "all" && r[key] !== type) return false;
        if (!needle) return true;
        return [r.full_name, r.company, r.email, r[key], r.amount]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(needle));
      })
      .sort((a, b) => {
        const diff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        return sort === "newest" ? -diff : diff;
      });
  }, [rows, q, status, type, sort, isPartner]);

  const pager = usePagination(filtered, {
    perPage: 10,
    resetKey: `${q}|${status}|${type}|${sort}`,
  });

  function exportCsv() {
    if (!filtered.length) return;
    const first = filtered[0];
    if (!first) return;
    const keys = Object.keys(first);
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [keys.join(","), ...filtered.map((r) => keys.map((k) => esc(r[k])).join(","))].join(
      "\n",
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `${table}.csv`;
    a.click();
  }

  const columns: Column<Row>[] = [
    {
      key: "person",
      header: "Contact",
      cell: (r) => (
        <div className="min-w-0 max-w-[16rem]">
          <p className="truncate font-semibold">{r.full_name || "—"}</p>
          <p className="truncate text-xs text-muted-foreground">
            {r.company || "No company given"}
          </p>
        </div>
      ),
    },
    {
      key: "email",
      header: "Email",
      cell: (r) => (
        <a href={`mailto:${r.email}`} className="text-signal hover:underline">
          {r.email}
        </a>
      ),
      className: "hidden md:table-cell",
      headClassName: "hidden md:table-cell",
    },
    {
      key: "type",
      header: isPartner ? "Partner type" : "Funding purpose",
      cell: (r) => {
        const value = isPartner ? r.partner_type : r.funding_purpose;
        return <span className="text-muted-foreground">{value || "—"}</span>;
      },
      className: "hidden lg:table-cell",
      headClassName: "hidden lg:table-cell",
    },
    {
      key: "amount",
      header: "Amount",
      cell: (r) => <span className="whitespace-nowrap">{r.amount ? `£${r.amount}` : "—"}</span>,
      className: "hidden xl:table-cell",
      headClassName: "hidden xl:table-cell",
    },
    {
      key: "when",
      header: "Received",
      cell: (r) => (
        <span className="whitespace-nowrap text-muted-foreground">{when(r.created_at)}</span>
      ),
      className: "hidden sm:table-cell",
      headClassName: "hidden sm:table-cell",
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <div className="flex items-center gap-2">
          <Badge tone={statusTone(r.status)} className="sm:hidden">
            {statusLabel(r.status)}
          </Badge>
          <select
            value={r.status}
            onChange={(e) => void setRowStatus(r.id, e.target.value)}
            aria-label={`Status for ${r.full_name}`}
            className={`${inputCls} hidden w-32 py-1.5 text-xs font-semibold sm:block`}
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
        </div>
      ),
    },
    {
      key: "expand",
      header: "",
      headClassName: "w-10",
      cell: (r) => (
        <button
          type="button"
          onClick={() => setOpen(open === r.id ? null : r.id)}
          aria-expanded={open === r.id}
          aria-label={open === r.id ? "Hide details" : "Show details"}
          className="grid h-8 w-8 place-items-center rounded-lg border hover:bg-secondary"
        >
          <ChevronDown className={`h-4 w-4 transition ${open === r.id ? "rotate-180" : ""}`} />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statuses.map((s) => {
          const count = rows.filter((r) => r.status === s).length;
          const active = status === s;
          return (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(active ? "all" : s)}
              aria-pressed={active}
              className={`flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg ${
                active ? "ring-2 ring-signal/40" : ""
              }`}
            >
              <span>
                <span className="block text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  {statusLabel(s)}
                </span>
                <span className="mt-2 block font-display text-2xl font-semibold leading-none">
                  {count}
                </span>
              </span>
              <Badge tone={statusTone(s)}>{statusLabel(s)}</Badge>
            </button>
          );
        })}
      </div>

      <Card>
        <CardHeader
          title={isPartner ? "Partner applications" : "Funding enquiries"}
          description={
            isPartner
              ? "Applications from firms interested in the partner programme."
              : "Submissions from the website's funding enquiry forms."
          }
          actions={
            <button
              type="button"
              onClick={exportCsv}
              disabled={!filtered.length}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold hover:bg-secondary disabled:opacity-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </button>
          }
        />
        <Toolbar>
          <SearchInput
            value={q}
            onChange={setQ}
            placeholder={`Search ${isPartner ? "applications" : "enquiries"} by name, email or company`}
          />
          <FilterSelect
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All statuses" },
              ...statuses.map((s) => ({ value: s, label: statusLabel(s) })),
            ]}
          />
          <FilterSelect
            label={isPartner ? "Partner type" : "Funding purpose"}
            value={type}
            onChange={setType}
            options={[
              { value: "all", label: "All types" },
              ...types.map((t) => ({ value: t, label: t })),
            ]}
          />
          <FilterSelect
            label="Sort"
            value={sort}
            onChange={setSort}
            options={[
              { value: "newest", label: "Newest first" },
              { value: "oldest", label: "Oldest first" },
            ]}
          />
        </Toolbar>
        {error && (
          <p
            role="alert"
            className="mx-4 mb-3 rounded-lg bg-destructive/5 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        <DataTable
          columns={columns}
          rows={pager.visible}
          getKey={(r) => r.id}
          empty={
            rows.length
              ? "No records match these filters. Try clearing the search or status filter."
              : "Nothing has been submitted yet."
          }
          renderDetails={(r) => (
            <dl className="grid gap-3 rounded-xl border bg-card p-4 text-sm sm:grid-cols-2 xl:grid-cols-3">
              {Object.entries(r)
                .filter(([k]) => k !== "id")
                .map(([k, v]) => (
                  <div key={k} className="min-w-0">
                    <dt className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                      {k.replace(/_/g, " ")}
                    </dt>
                    <dd className="mt-0.5 break-words">{String(v ?? "—")}</dd>
                  </div>
                ))}
            </dl>
          )}
          isExpanded={(r) => open === r.id}
        />
        <Pagination pager={pager} label={isPartner ? "applications" : "enquiries"} />
      </Card>
    </div>
  );
}
