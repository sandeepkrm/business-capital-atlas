import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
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

const tabs = ["Enquiries", "Funding Inbox", "FundingMate AI", "WhatsApp Connect", "Company", "Partners", "Pages", "Blog", "Lenders", "Menu", "SEO", "Media"] as const;
type Tab = (typeof tabs)[number];

export function AdminApp() {
  const [user, setUser] = useState<StaffUser | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>("Enquiries");

  useEffect(() => {
    authApi.me().then(({ user: current }) => {
      setUser(current);
      setIsAdmin(current.roles.some((r) => r.role === "admin"));
    }).catch(() => { setUser(null); setIsAdmin(null); }).finally(() => setReady(true));
  }, []);

  if (!ready) return <div className="p-10 text-muted-foreground">Loading…</div>;
  if (!user) return <AuthCard onAuthenticated={(next) => { setUser(next); setIsAdmin(next.roles.some((r) => r.role === "admin")); }} />;
  if (isAdmin === null) return <div className="p-10 text-muted-foreground">Checking access…</div>;
  if (!isAdmin)
    return (
      <Shell email={user.email} onSignOut={() => { void authApi.logout().finally(() => setUser(null)); }}>
        <div className="mx-auto max-w-md rounded-2xl border bg-card p-8 text-center">
          <p className="font-display text-xl font-semibold">No admin access</p>
          <p className="mt-2 text-sm text-muted-foreground">Your account is signed in but does not have the admin role. Ask an administrator to grant access.</p>
        </div>
      </Shell>
    );

  return (
    <Shell email={user.email} onSignOut={() => { void authApi.logout().finally(() => setUser(null)); }}>
      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === t ? "bg-ink text-ink-foreground" : "bg-card border hover:bg-secondary"}`}>{t}</button>
        ))}
      </div>
      {tab === "Enquiries" && <LeadsPanel table="enquiries" />}
      {tab === "Funding Inbox" && <InboxPanel />}
      {tab === "FundingMate AI" && <KnowledgePanel />}
      {tab === "WhatsApp Connect" && <WhatsAppPanel />}
      {tab === "Company" && <CompanyPanel />}
      {tab === "Partners" && <LeadsPanel table="partner_applications" />}
      {tab === "Pages" && <PagesPanel kind="page" />}
      {tab === "Blog" && <PagesPanel kind="post" />}
      {tab === "Lenders" && <LendersPanel />}
      {tab === "Menu" && <NavPanel />}
      {tab === "SEO" && <SeoPanel />}
      {tab === "Media" && <MediaPanel />}
    </Shell>
  );
}

function Shell({ email, children, onSignOut }: { email?: string | undefined; children: React.ReactNode; onSignOut: () => void }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container-x flex h-16 items-center justify-between">
          <div className="flex items-center gap-4"><Link to="/"><Logo className="h-9" /></Link><span className="eyebrow">CMS</span></div>
          <div className="flex items-center gap-3 text-sm"><span className="text-muted-foreground">{email}</span><button onClick={onSignOut} className="rounded-full border px-3 py-1.5 hover:bg-secondary">Sign out</button></div>
        </div>
      </header>
      <main className="container-x py-8">{children}</main>
    </div>
  );
}

function AuthCard({ onAuthenticated }: { onAuthenticated: (user: StaffUser) => void }) {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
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
    try { await submit(e); } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not sign in.");
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-background p-6">
      <form onSubmit={submitSafe} className="w-full max-w-sm space-y-4 rounded-3xl border bg-card p-8 shadow-xl">
        <Logo className="h-10" />
        <h1 className="font-display text-2xl font-semibold">{mode === "in" ? "Sign in to the CMS" : "Create account"}</h1>
        <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} autoComplete="email" />
        <input type="password" required minLength={8} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} autoComplete={mode === "in" ? "current-password" : "new-password"} />
        {msg && <p className="text-sm text-muted-foreground" role="status">{msg}</p>}
        <button disabled={busy} className="btn-primary w-full">{busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}</button>
        {mode === "up" && <p className="text-sm text-muted-foreground">New accounts do not receive CMS access automatically. An admin must grant your role.</p>}
        <button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")} className="w-full text-sm text-signal">{mode === "in" ? "First time? Create an account" : "Have an account? Sign in"}</button>
      </form>
    </div>
  );
}
