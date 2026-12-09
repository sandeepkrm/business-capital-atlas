import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Bot,
  Building2,
  FileText,
  Handshake,
  Landmark,
  MessagesSquare,
  Newspaper,
} from "lucide-react";
import { adminList } from "@/integrations/api/admin.api";
import { chatApi } from "@/integrations/api/chat.api";
import {
  Badge,
  Card,
  CardHeader,
  DataTable,
  StatCard,
  statusLabel,
  statusTone,
  type Column,
} from "./ui";
import type { TabId } from "./nav";

type Enquiry = {
  id: string;
  full_name: string;
  company: string | null;
  email: string;
  created_at: string;
  status: string;
  funding_purpose?: string | null;
  amount?: string | null;
};

type PageRow = { id: string; slug: string; title: string; published: boolean };
type LenderRow = { id?: string; name: string; visible: boolean; relationship: string };
type Convo = { id: string; status: string; last_message_at: string };

const when = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
};

export function OverviewPanel({ onNavigate }: { onNavigate: (tab: TabId) => void }) {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [partners, setPartners] = useState<Enquiry[]>([]);
  const [pages, setPages] = useState<PageRow[]>([]);
  const [posts, setPosts] = useState<PageRow[]>([]);
  const [lenders, setLenders] = useState<LenderRow[]>([]);
  const [convos, setConvos] = useState<Convo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const run = async () => {
      const results = await Promise.allSettled([
        adminList<Enquiry>("enquiries"),
        adminList<Enquiry>("partner-applications"),
        adminList<PageRow>("pages?kind=page"),
        adminList<PageRow>("pages?kind=post"),
        adminList<LenderRow>("lenders"),
        chatApi.conversations(),
      ]);
      if (!alive) return;
      const [e, p, pg, po, l, c] = results;
      if (e.status === "fulfilled") setEnquiries((e.value ?? []) as Enquiry[]);
      if (p.status === "fulfilled") setPartners((p.value ?? []) as Enquiry[]);
      if (pg.status === "fulfilled") setPages((pg.value ?? []) as PageRow[]);
      if (po.status === "fulfilled") setPosts((po.value ?? []) as PageRow[]);
      if (l.status === "fulfilled") setLenders((l.value ?? []) as LenderRow[]);
      if (c.status === "fulfilled") setConvos(c.value.data ?? []);
      if (results.every((r) => r.status === "rejected")) {
        setError(
          "Could not reach the CMS API. Check your connection and permissions, then refresh.",
        );
      }
      setLoading(false);
    };
    void run();
    return () => {
      alive = false;
    };
  }, []);

  const stats = useMemo(() => {
    const newEnquiries = enquiries.filter((r) => r.status === "new").length;
    const openChats = convos.filter((c) => c.status !== "closed").length;
    const publishedPages = pages.filter((p) => p.published).length;
    const publishedPosts = posts.filter((p) => p.published).length;
    const visibleLenders = lenders.filter((l) => l.visible).length;
    const newPartners = partners.filter((p) => p.status === "new").length;
    return { newEnquiries, openChats, publishedPages, publishedPosts, visibleLenders, newPartners };
  }, [enquiries, convos, pages, posts, lenders, partners]);

  const latest = useMemo(
    () =>
      [...enquiries]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 5),
    [enquiries],
  );

  const columns: Column<Enquiry>[] = [
    {
      key: "person",
      header: "Enquiry",
      cell: (r) => (
        <div className="min-w-0">
          <p className="truncate font-semibold">{r.full_name}</p>
          <p className="truncate text-xs text-muted-foreground">{r.company || r.email}</p>
        </div>
      ),
    },
    {
      key: "purpose",
      header: "Purpose",
      cell: (r) => (
        <span className="text-muted-foreground">
          {r.funding_purpose || "—"}
          {r.amount ? ` · £${r.amount}` : ""}
        </span>
      ),
      className: "hidden md:table-cell",
      headClassName: "hidden md:table-cell",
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
      cell: (r) => <Badge tone={statusTone(r.status)}>{statusLabel(r.status)}</Badge>,
    },
  ];

  const quickActions: { id: TabId; label: string; hint: string; icon: React.ReactNode }[] = [
    {
      id: "enquiries",
      label: "Review enquiries",
      hint: `${stats.newEnquiries} awaiting a first response`,
      icon: <MessagesSquare className="h-4 w-4" />,
    },
    {
      id: "pages",
      label: "Edit pages",
      hint: `${stats.publishedPages} published of ${pages.length}`,
      icon: <FileText className="h-4 w-4" />,
    },
    {
      id: "lenders",
      label: "Lender directory",
      hint: `${stats.visibleLenders} visible of ${lenders.length}`,
      icon: <Landmark className="h-4 w-4" />,
    },
    {
      id: "company",
      label: "Company details",
      hint: "Legal identity, contact and social links",
      icon: <Building2 className="h-4 w-4" />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border bg-card p-5 sm:p-6">
        <p className="eyebrow">Dashboard</p>
        <h2 className="mt-2 font-display text-2xl font-semibold">Welcome back</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Everything staff maintain lives here: enquiries, live conversations, CMS content and the
          lender directory used by the loan pages.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="New enquiries"
          value={loading ? "—" : stats.newEnquiries}
          hint={loading ? "Loading…" : `${enquiries.length} total received`}
          icon={<MessagesSquare className="h-4 w-4 text-signal" />}
          onClick={() => onNavigate("enquiries")}
        />
        <StatCard
          label="Open conversations"
          value={loading ? "—" : stats.openChats}
          hint={loading ? "Loading…" : `${convos.length} conversations this period`}
          icon={<Bot className="h-4 w-4 text-signal" />}
          onClick={() => onNavigate("inbox")}
        />
        <StatCard
          label="Partner applications"
          value={loading ? "—" : stats.newPartners}
          hint={loading ? "Loading…" : `${partners.length} total applications`}
          icon={<Handshake className="h-4 w-4 text-signal" />}
          onClick={() => onNavigate("partners")}
        />
        <StatCard
          label="Published pages"
          value={loading ? "—" : stats.publishedPages}
          hint={loading ? "Loading…" : `${pages.length} CMS pages in draft or published`}
          icon={<FileText className="h-4 w-4 text-signal" />}
          onClick={() => onNavigate("pages")}
        />
        <StatCard
          label="Blog posts"
          value={loading ? "—" : stats.publishedPosts}
          hint={loading ? "Loading…" : `${posts.length} posts in total`}
          icon={<Newspaper className="h-4 w-4 text-signal" />}
          onClick={() => onNavigate("blog")}
        />
        <StatCard
          label="Visible lenders"
          value={loading ? "—" : stats.visibleLenders}
          hint={loading ? "Loading…" : `${lenders.length} rows in the directory`}
          icon={<Landmark className="h-4 w-4 text-signal" />}
          onClick={() => onNavigate("lenders")}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader
            title="Latest enquiries"
            description="The five most recent submissions from the website."
            actions={
              <button
                type="button"
                onClick={() => onNavigate("enquiries")}
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold hover:bg-secondary"
              >
                View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            }
          />
          <DataTable
            columns={columns}
            rows={latest}
            getKey={(r) => r.id}
            empty={loading ? "Loading enquiries…" : "No enquiries yet."}
            minWidth="min-w-[520px]"
          />
        </Card>

        <Card>
          <CardHeader
            title="Quick actions"
            description="Jump straight to the area that needs attention."
          />
          <ul className="divide-y">
            {quickActions.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => onNavigate(a.id)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-secondary/60"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-secondary text-foreground">
                    {a.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{a.label}</span>
                    <span className="block truncate text-xs text-muted-foreground">{a.hint}</span>
                  </span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
