import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  ExternalLink,
  LogOut,
  Menu as MenuIcon,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import { authApi, type StaffUser } from "@/integrations/api/auth.api";
import { Logo } from "@/components/SiteShell";
import { field } from "@/components/EnquiryForm";
import { LeadsPanel } from "./LeadsPanel";
import { PagesPanel } from "./PagesPanel";
import { NavPanel } from "./NavPanel";
import { SeoPanel } from "./SeoPanel";
import { MediaPanel } from "./MediaPanel";
import { LendersPanel } from "./LendersPanel";
import { CompanyPanel } from "./CompanyPanel";
import { KnowledgePanel } from "./KnowledgePanel";
import { InboxPanel } from "./InboxPanel";
import { WhatsAppPanel } from "./WhatsAppPanel";
import { OverviewPanel } from "./OverviewPanel";
import { NAV_GROUPS, isTabId, navItem, type TabId } from "./nav";

const TAB_STORAGE_KEY = "fc-admin-tab";
const SIDEBAR_STORAGE_KEY = "fc-admin-sidebar-collapsed";

function readStoredTab(): TabId {
  if (typeof window === "undefined") return "overview";
  try {
    const stored = window.localStorage.getItem(TAB_STORAGE_KEY);
    return isTabId(stored) ? stored : "overview";
  } catch {
    return "overview";
  }
}

function readStoredCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function AdminApp() {
  const [user, setUser] = useState<StaffUser | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState<TabId>(readStoredTab);

  useEffect(() => {
    authApi
      .me()
      .then(({ user: current }) => {
        setUser(current);
        setIsAdmin(current.roles.some((r) => r.role === "admin"));
      })
      .catch(() => {
        setUser(null);
        setIsAdmin(null);
      })
      .finally(() => setReady(true));
  }, []);

  const navigate = useCallback((next: TabId) => {
    setTab(next);
    try {
      window.localStorage.setItem(TAB_STORAGE_KEY, next);
    } catch {
      /* storage unavailable — tab still changes for this session */
    }
  }, []);

  const signOut = () => {
    void authApi.logout().finally(() => setUser(null));
  };

  if (!ready)
    return (
      <div className="grid min-h-screen place-items-center bg-background text-muted-foreground">
        <p role="status">Loading the dashboard…</p>
      </div>
    );
  if (!user)
    return (
      <AuthCard
        onAuthenticated={(next) => {
          setUser(next);
          setIsAdmin(next.roles.some((r) => r.role === "admin"));
        }}
      />
    );
  if (isAdmin === null)
    return (
      <div className="grid min-h-screen place-items-center bg-background text-muted-foreground">
        <p role="status">Checking access…</p>
      </div>
    );
  if (!isAdmin)
    return (
      <Shell email={user.email} onSignOut={signOut} sidebar={false}>
        <div className="mx-auto max-w-md rounded-2xl border bg-card p-8 text-center">
          <p className="font-display text-xl font-semibold">No admin access</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Your account is signed in but does not have the admin role. Ask an administrator to
            grant access.
          </p>
        </div>
      </Shell>
    );

  return (
    <Shell email={user.email} onSignOut={signOut} tab={tab} onTab={navigate}>
      {tab === "overview" && <OverviewPanel onNavigate={navigate} />}
      {tab === "enquiries" && <LeadsPanel table="enquiries" />}
      {tab === "partners" && <LeadsPanel table="partner_applications" />}
      {tab === "inbox" && <InboxPanel />}
      {tab === "knowledge" && <KnowledgePanel />}
      {tab === "whatsapp" && <WhatsAppPanel />}
      {tab === "company" && <CompanyPanel />}
      {tab === "pages" && <PagesPanel kind="page" />}
      {tab === "blog" && <PagesPanel kind="post" />}
      {tab === "lenders" && <LendersPanel />}
      {tab === "menu" && <NavPanel />}
      {tab === "seo" && <SeoPanel />}
      {tab === "media" && <MediaPanel />}
      <p className="sr-only" aria-live="polite">
        {navItem(tab).label} section loaded.
      </p>
    </Shell>
  );
}

/* -------------------------------------------------------------------------- */
/*  Sidebar layout                                                             */
/* -------------------------------------------------------------------------- */

function Shell({
  email,
  onSignOut,
  tab = "overview",
  onTab,
  sidebar = true,
  children,
}: {
  email?: string;
  onSignOut: () => void;
  tab?: TabId;
  onTab?: (tab: TabId) => void;
  sidebar?: boolean;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(readStoredCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const meta = navItem(tab);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  useEffect(() => {
    setMobileOpen(false);
  }, [tab]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  if (!sidebar) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-card">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
            <Link to="/" className="flex items-center gap-3" aria-label="FundingCompany home">
              <Logo className="h-9" />
              <span className="eyebrow">CMS</span>
            </Link>
            <div className="flex items-center gap-3 text-sm">
              {email && <span className="hidden text-muted-foreground sm:inline">{email}</span>}
              <button
                onClick={onSignOut}
                className="rounded-full border px-3 py-1.5 font-semibold hover:bg-secondary"
              >
                Sign out
              </button>
            </div>
          </div>
        </header>
        <main className="px-4 py-8 sm:px-6">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-ink/50 backdrop-blur-sm lg:hidden"
        />
      )}

      <div className="lg:grid lg:grid-cols-[auto_minmax(0,1fr)]">
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-ink text-ink-foreground shadow-2xl transition-transform duration-200 lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:translate-x-0 lg:shadow-none ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          } ${collapsed ? "lg:w-[84px]" : "lg:w-72"}`}
          aria-label="Admin navigation"
        >
          <div
            className={`flex h-16 shrink-0 items-center justify-between gap-2 border-b border-ink-foreground/10 px-4 ${
              collapsed ? "lg:h-auto lg:flex-col lg:justify-center lg:gap-1 lg:px-2 lg:py-3" : ""
            }`}
          >
            <Link
              to="/"
              aria-label="FundingCompany home"
              className={`rounded-xl bg-card px-2.5 py-2 ${collapsed ? "lg:hidden" : ""}`}
            >
              <Logo className="h-8" />
            </Link>
            <Link
              to="/"
              aria-label="FundingCompany home"
              className={`hidden h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-card ${
                collapsed ? "lg:flex" : ""
              }`}
            >
              <Logo className="h-10 max-w-none" />
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              className="hidden h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-foreground/60 transition hover:bg-ink-foreground/10 hover:text-ink-foreground lg:grid"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-5 w-5" />
              ) : (
                <PanelLeftClose className="h-5 w-5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="grid h-9 w-9 place-items-center rounded-lg text-ink-foreground/60 transition hover:bg-ink-foreground/10 hover:text-ink-foreground lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav aria-label="Admin sections" className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                <p
                  className={`px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-foreground/40 ${
                    collapsed ? "lg:sr-only" : ""
                  }`}
                >
                  {group.label}
                </p>
                <ul className="space-y-1">
                  {group.items.map((item) => {
                    const active = item.id === tab;
                    const Icon = item.icon;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => onTab?.(item.id)}
                          title={collapsed ? item.label : undefined}
                          aria-current={active ? "page" : undefined}
                          className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                            active
                              ? "bg-accent text-accent-foreground shadow-lg shadow-black/10"
                              : "text-ink-foreground/70 hover:bg-ink-foreground/10 hover:text-ink-foreground"
                          } ${collapsed ? "lg:justify-center lg:px-2" : ""}`}
                        >
                          <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                          <span className={`truncate text-left ${collapsed ? "lg:sr-only" : ""}`}>
                            {item.label}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="shrink-0 border-t border-ink-foreground/10 p-3">
            <Link
              to="/"
              target="_blank"
              rel="noopener"
              title={collapsed ? "View site" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-foreground/70 transition hover:bg-ink-foreground/10 hover:text-ink-foreground ${
                collapsed ? "lg:justify-center lg:px-2" : ""
              }`}
            >
              <ExternalLink className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span className={collapsed ? "lg:sr-only" : ""}>View site</span>
            </Link>
          </div>
        </aside>

        <div className="flex min-h-screen min-w-0 flex-col">
          <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
            <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
                aria-expanded={mobileOpen}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border bg-card hover:bg-secondary lg:hidden"
              >
                <MenuIcon className="h-5 w-5" />
              </button>
              <div className="min-w-0 flex-1">
                <h1 className="truncate font-display text-base font-semibold sm:text-lg">
                  {meta.label}
                </h1>
                <p className="hidden truncate text-xs text-muted-foreground sm:block">
                  {meta.description}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {email && (
                  <span className="hidden max-w-[16rem] truncate text-xs text-muted-foreground md:inline">
                    {email}
                  </span>
                )}
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold hover:bg-secondary"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            </div>
          </header>
          <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Authentication                                                             */
/* -------------------------------------------------------------------------- */

function AuthCard({ onAuthenticated }: { onAuthenticated: (user: StaffUser) => void }) {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    if (mode === "in") {
      const { user } = await authApi.login(email, password);
      onAuthenticated(user);
    } else {
      const { user } = await authApi.register(email, password);
      onAuthenticated(user);
    }
    setBusy(false);
  }

  async function submitSafe(e: React.FormEvent) {
    try {
      await submit(e);
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not sign in.");
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-background p-6">
      <form
        onSubmit={submitSafe}
        className="w-full max-w-sm space-y-4 rounded-3xl border bg-card p-8 shadow-xl"
      >
        <Logo className="h-10" />
        <h1 className="font-display text-2xl font-semibold">
          {mode === "in" ? "Sign in to the CMS" : "Create account"}
        </h1>
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={field}
          autoComplete="email"
        />
        <input
          type="password"
          required
          minLength={8}
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={field}
          autoComplete={mode === "in" ? "current-password" : "new-password"}
        />
        {msg && (
          <p className="text-sm text-muted-foreground" role="status">
            {msg}
          </p>
        )}
        <button disabled={busy} className="btn-primary w-full">
          {busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}
        </button>
        {mode === "up" && (
          <p className="text-sm text-muted-foreground">
            New accounts do not receive CMS access automatically. An admin must grant your role.
          </p>
        )}
        {/* <button
          type="button"
          onClick={() => setMode(mode === "in" ? "up" : "in")}
          className="w-full text-sm text-signal"
        >
          {mode === "in" ? "First time? Create an account" : "Have an account? Sign in"}
        </button> */}
      </form>
    </div>
  );
}
