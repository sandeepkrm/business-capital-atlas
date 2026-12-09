import { Fragment, useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";

/* -------------------------------------------------------------------------- */
/*  Shared styles                                                              */
/* -------------------------------------------------------------------------- */

export const inputCls =
  "w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-signal focus:ring-2 focus:ring-signal/20 disabled:opacity-60";

export const btnGhost =
  "inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/40";

/* -------------------------------------------------------------------------- */
/*  Layout primitives                                                          */
/* -------------------------------------------------------------------------- */

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`overflow-hidden rounded-2xl border bg-card ${className}`}>
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b p-4 sm:p-5">
      <div className="min-w-0">
        <h2 className="font-display text-base font-semibold">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Toolbar({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`flex flex-wrap items-end gap-3 p-4 sm:p-5 ${className}`}>{children}</div>;
}

export function Field({
  label,
  children,
  className = "",
}: {
  label: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block text-sm font-medium ${className}`}>
      <span className="mb-1 block">{label}</span>
      {children}
    </label>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="grid place-items-center px-6 py-16 text-center">
      <div className="max-w-sm">
        <p className="font-display text-lg font-semibold">{title}</p>
        {description && <p className="mt-2 text-sm text-muted-foreground">{description}</p>}
        {action && <div className="mt-4 flex justify-center">{action}</div>}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Filters                                                                    */
/* -------------------------------------------------------------------------- */

export function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`relative min-w-[13rem] flex-1 sm:max-w-xs ${className}`}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={`${inputCls} pl-9 ${value ? "pr-9" : ""}`}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export type FilterOption = { value: string; label: string };

export function FilterSelect({
  label,
  value,
  onChange,
  options,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  className?: string;
}) {
  return (
    <label
      className={`block text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground ${className}`}
    >
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 block w-full min-w-[9rem] rounded-lg border bg-background px-3 py-2 text-sm font-normal normal-case tracking-normal text-foreground outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/* -------------------------------------------------------------------------- */
/*  Badges & stats                                                             */
/* -------------------------------------------------------------------------- */

export type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const tones: Record<Tone, string> = {
  neutral: "bg-secondary text-secondary-foreground",
  info: "bg-signal/10 text-signal",
  success: "bg-accent text-accent-foreground",
  warning: "bg-amber-100 text-amber-900",
  danger: "bg-destructive/10 text-destructive",
};

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

const statusTones: Record<string, Tone> = {
  new: "info",
  contacted: "warning",
  "in progress": "success",
  open: "info",
  agent: "warning",
  whatsapp: "success",
  closed: "neutral",
};

export function statusTone(status: string): Tone {
  return statusTones[status.toLowerCase()] ?? "neutral";
}

export function StatusDot({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-1.5 w-1.5 rounded-full bg-current ${className}`}
    />
  );
}

export function statusLabel(status: string): string {
  if (status === "whatsapp") return "WhatsApp";
  if (status === "agent") return "Team handling";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  onClick,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  onClick?: () => void;
}) {
  const content = (
    <>
      <span className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
        {label}
        {icon}
      </span>
      <span className="mt-3 block font-display text-3xl font-semibold leading-none">{value}</span>
      {hint && <span className="mt-2 block text-xs text-muted-foreground">{hint}</span>}
    </>
  );
  const className =
    "rounded-2xl border bg-card p-4 text-left transition sm:p-5 " +
    (onClick
      ? "hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
      : "");
  if (!onClick) return <div className={className}>{content}</div>;
  return (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*  Table                                                                      */
/* -------------------------------------------------------------------------- */

export type Column<T> = {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  headClassName?: string;
};

export function DataTable<T>({
  columns,
  rows,
  getKey,
  empty = "Nothing to show yet.",
  minWidth = "min-w-[720px]",
  renderDetails,
  isExpanded,
  rowClassName,
}: {
  columns: Column<T>[];
  rows: T[];
  getKey: (row: T) => string;
  empty?: string;
  minWidth?: string;
  renderDetails?: (row: T) => ReactNode;
  isExpanded?: (row: T) => boolean;
  rowClassName?: (row: T) => string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className={`w-full ${minWidth} border-collapse text-left text-sm`}>
        <thead className="bg-secondary/60 text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={`whitespace-nowrap px-4 py-3 font-bold ${c.headClassName ?? ""}`}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => {
            const key = getKey(row);
            return (
              <Fragment key={key}>
                <tr
                  className={`align-top transition hover:bg-secondary/40 ${rowClassName?.(row) ?? ""}`}
                >
                  {columns.map((c) => (
                    <td key={c.key} className={`px-4 py-3 ${c.className ?? ""}`}>
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
                {renderDetails && isExpanded?.(row) && (
                  <tr className="bg-secondary/30">
                    <td colSpan={columns.length} className="px-4 pb-4 pt-0">
                      {renderDetails(row)}
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
          {!rows.length && (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-14 text-center text-sm text-muted-foreground"
              >
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Pagination                                                                 */
/* -------------------------------------------------------------------------- */

export const PER_PAGE_OPTIONS = [10, 25, 50, 100];

const PER_PAGE_KEY = "fc-admin-per-page";

function storedPerPage(fallback: number): number {
  if (typeof window === "undefined") return fallback;
  try {
    const value = Number(window.localStorage.getItem(PER_PAGE_KEY));
    return PER_PAGE_OPTIONS.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export type PagerView = {
  page: number;
  perPage: number;
  pageCount: number;
  total: number;
  start: number;
  end: number;
  setPage: (page: number) => void;
  setPerPage: (perPage: number) => void;
};

export function usePagination<T>(
  rows: T[],
  opts: { perPage?: number; resetKey?: string } = {},
): PagerView & { visible: T[] } {
  const { perPage: initialPerPage = 10, resetKey = "" } = opts;
  const [page, setPage] = useState(1);
  const [perPage, setPerPageState] = useState(() => storedPerPage(initialPerPage));
  const pageCount = Math.max(1, Math.ceil(rows.length / perPage));

  const setPerPage = (next: number) => {
    setPerPageState(next);
    try {
      window.localStorage.setItem(PER_PAGE_KEY, String(next));
    } catch {
      /* storage unavailable — the choice still applies for this session */
    }
  };

  useEffect(() => {
    setPage(1);
  }, [resetKey, perPage]);

  useEffect(() => {
    setPage((p) => Math.min(p, pageCount));
  }, [pageCount]);

  const current = Math.min(page, pageCount);
  const start = (current - 1) * perPage;
  const visible = rows.slice(start, start + perPage);

  return {
    page: current,
    perPage,
    pageCount,
    total: rows.length,
    start: rows.length ? start + 1 : 0,
    end: Math.min(start + perPage, rows.length),
    setPage,
    setPerPage,
    visible,
  };
}

function pageItems(page: number, pageCount: number): (number | "gap-start" | "gap-end")[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const items: (number | "gap-start" | "gap-end")[] = [1];
  const from = Math.max(2, page - 1);
  const to = Math.min(pageCount - 1, page + 1);
  if (from > 2) items.push("gap-start");
  for (let i = from; i <= to; i += 1) items.push(i);
  if (to < pageCount - 1) items.push("gap-end");
  items.push(pageCount);
  return items;
}

const pageBtn =
  "grid h-8 min-w-8 place-items-center rounded-lg border px-2 text-sm font-semibold transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 disabled:cursor-not-allowed disabled:opacity-40";

export function Pagination({
  pager,
  label = "records",
  hidePerPage = false,
}: {
  pager: PagerView;
  label?: string;
  hidePerPage?: boolean;
}) {
  if (pager.total === 0) return null;
  return (
    <div className="flex flex-col gap-3 border-t px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p className="text-muted-foreground" aria-live="polite">
        Showing{" "}
        <span className="font-semibold text-foreground">
          {pager.start}–{pager.end}
        </span>{" "}
        of <span className="font-semibold text-foreground">{pager.total}</span> {label}
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {!hidePerPage && (
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="hidden sm:inline">Rows per page</span>
            <select
              value={pager.perPage}
              onChange={(e) => pager.setPerPage(Number(e.target.value))}
              aria-label="Records per page"
              className="rounded-lg border bg-background px-2 py-1.5 text-sm text-foreground outline-none focus:border-signal focus:ring-2 focus:ring-signal/20"
            >
              {PER_PAGE_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}
        <nav className="flex flex-wrap items-center gap-1" aria-label="Pagination">
          <button
            type="button"
            onClick={() => pager.setPage(pager.page - 1)}
            disabled={pager.page <= 1}
            aria-label="Previous page"
            className={`${pageBtn} px-2`}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          {pageItems(pager.page, pager.pageCount).map((item) =>
            typeof item === "number" ? (
              <button
                key={item}
                type="button"
                onClick={() => pager.setPage(item)}
                aria-label={`Page ${item}`}
                aria-current={item === pager.page ? "page" : undefined}
                className={`${pageBtn} ${
                  item === pager.page
                    ? "border-ink bg-ink text-ink-foreground hover:bg-ink"
                    : "bg-background"
                }`}
              >
                {item}
              </button>
            ) : (
              <span key={item} aria-hidden="true" className="px-1 text-muted-foreground">
                …
              </span>
            ),
          )}
          <button
            type="button"
            onClick={() => pager.setPage(pager.page + 1)}
            disabled={pager.page >= pager.pageCount}
            aria-label="Next page"
            className={`${pageBtn} px-2`}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </nav>
      </div>
    </div>
  );
}
