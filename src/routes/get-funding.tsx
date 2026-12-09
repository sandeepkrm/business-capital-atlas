import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { Confirmation, field } from "@/components/EnquiryForm";
import { Page, PageHero, RiskNotice, seo } from "@/components/SiteShell";
import { submitEnquiry } from "@/lib/leads.functions";
import { amountError, businessQuestions, parseAmount, questionsFor, reasonLabel, reasons, type Question } from "@/lib/quote-flow";

const crumbs = [{ name: "Get funding", path: "/get-funding" }];

export const Route = createFileRoute("/get-funding")({
  validateSearch: (s) => z.object({ amount: z.string().max(20).optional(), reason: z.string().max(40).optional() }).parse(s),
  head: ({ matches }) => seo({ matches,
    title: "Start Your Funding Search | Compare UK Business Finance | FundingCompany",
    description: "Tell us how much you need and why. A few quick questions help us find business finance routes that may suit you — free, no obligation and no impact on your credit score.",
    path: "/get-funding", crumbs,
  }),
  component: GetFunding,
});

function errText(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  try { const j = JSON.parse(m); if (Array.isArray(j) && j[0]?.message) return j[0].message as string; } catch { /* plain */ }
  return m || "Something went wrong. Please try again.";
}

function Ask({ q, value, onChange }: { q: Question; value: string; onChange: (v: string) => void }) {
  if (q.type === "choice")
    return (
      <fieldset>
        <legend className="font-semibold">{q.label}</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {q.options.map((o) => (
            <button
              type="button"
              key={o}
              onClick={() => onChange(value === o ? "" : o)}
              aria-pressed={value === o}
              className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                value === o ? "border-signal bg-secondary font-semibold" : "bg-background hover:border-signal"
              }`}
            >
              <span>{o}</span>
              {value === o && <Check className="h-4 w-4 text-signal shrink-0 ml-2" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </fieldset>
    );
  return (
    <label className="block font-semibold">{q.label}
      {q.type === "money"
        ? <div className="mt-2 flex items-center rounded-xl border bg-background px-4 font-normal"><span className="text-muted-foreground">£</span><input value={value} onChange={(e) => onChange(e.target.value.replace(/[^\d,]/g, ""))} inputMode="numeric" className="w-full bg-transparent px-2 py-3 outline-none" /></div>
        : <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} maxLength={500} className={`${field} mt-2 font-normal`} />}
    </label>
  );
}

export function GetFunding() {
  const search = Route.useSearch();
  const submit = useServerFn(submitEnquiry);
  const [amount, setAmount] = useState(search.amount ?? "");
  const [reason, setReason] = useState(reasons.some((r) => r.value === search.reason) ? search.reason! : "");
  const [step, setStep] = useState(search.amount && search.reason && !amountError(search.amount) ? 1 : 0);
  const [a, setA] = useState<Record<string, string>>({});
  const [c, setC] = useState({ full_name: "", company: "", email: "", phone: "", consent: false, website_hp: "" });
  const [state, setState] = useState<{ s: "idle" | "sending" | "done"; ref?: string; err?: string }>({ s: "idle" });
  const [err, setErr] = useState<string | null>(null);

  const rq = questionsFor(reason);
  const steps = ["Amount & reason", "Your details", reasonLabel(reason) || "Your needs", "Your business"];
  const bqIds = businessQuestions.map((q) => q.id);

  const [unlockedDetails, setUnlockedDetails] = useState({
    company: false,
    email: false,
    phone: false,
    consent: false,
  });

  const showCompany = Boolean(unlockedDetails.company || c.company.trim() || c.full_name.trim().length >= 2);
  const showEmail = Boolean(unlockedDetails.email || c.email.trim() || (showCompany && c.company.trim().length > 0));
  const showPhone = Boolean(unlockedDetails.phone || c.phone.trim() || (showEmail && c.email.trim().length > 0));
  const showConsent = Boolean(unlockedDetails.consent || c.consent || (showPhone && c.phone.trim().length > 0));

  const updateContact = (k: "full_name" | "company" | "email" | "phone", val: string) => {
    setErr(null);
    setState((prev) => { const { err: _previousError, ...next } = prev; return next; });
    setC((prev) => {
      const next = { ...prev, [k]: val };
      const allEmpty = !next.full_name.trim() && !next.company.trim() && !next.email.trim() && !next.phone.trim();
      if (allEmpty) {
        setUnlockedDetails({ company: false, email: false, phone: false, consent: false });
      }
      return next;
    });

    if (k === "full_name" && val.trim().length >= 2) {
      setUnlockedDetails((prev) => ({ ...prev, company: true }));
    } else if (k === "company" && val.trim().length > 0) {
      setUnlockedDetails((prev) => ({ ...prev, email: true }));
    } else if (k === "email" && val.trim().length > 0) {
      setUnlockedDetails((prev) => ({ ...prev, phone: true }));
    } else if (k === "phone" && val.trim().length > 0) {
      setUnlockedDetails((prev) => ({ ...prev, consent: true }));
    }
  };

  const set = (id: string) => (v: string) => {
    setErr(null);
    setState((prev) => { const { err: _previousError, ...rest } = prev; return rest; });
    setA((p) => {
      const next = { ...p };
      if (v) next[id] = v;
      else delete next[id];

      // Whenever an answer changes or clears, drop every later answer that
      // depended on it so those questions re-open from a clean state.
      const rqIdx = rq.findIndex((q) => q.id === id);
      if (rqIdx !== -1) {
        for (let i = rqIdx + 1; i < rq.length; i++) delete next[rq[i]!.id];
      }
      const bqIdx = bqIds.indexOf(id);
      if (bqIdx !== -1) {
        for (let i = bqIdx + 1; i < bqIds.length; i++) delete next[bqIds[i]!];
      }
      return next;
    });
  };

  function contactError(): string | null {
    if (c.full_name.trim().length < 2) return "Please enter your full name";
    if (!c.company.trim()) {
      setUnlockedDetails((prev) => ({ ...prev, company: true }));
      return "Please enter your business name";
    }
    if (!c.email.trim() || !c.email.includes("@") || !c.email.includes(".")) {
      setUnlockedDetails((prev) => ({ ...prev, company: true, email: true }));
      return "Please enter a valid email address";
    }
    if (!c.phone.trim()) {
      setUnlockedDetails((prev) => ({ ...prev, company: true, email: true, phone: true }));
      return "Please enter your phone number";
    }
    if (!c.consent) {
      setUnlockedDetails((prev) => ({ ...prev, company: true, email: true, phone: true, consent: true }));
      return "Please agree to the privacy policy and terms of service";
    }
    return null;
  }

  function needsError(): string | null {
    for (const q of rq) {
      if (a[q.id]) continue;
      if (q.id === "use") return "Please choose what the money will mainly be used for";
      if (q.id === "when") return "Please choose when you need the funds";
      return "Please answer each question";
    }
    return null;
  }

  function businessError(): string | null {
    if (!a["business_type"]) return "Please choose what type of business it is";
    if (!a["time_trading"]) return "Please choose how long it has been trading";
    if (!a["turnover"]) return "Please choose your annual turnover";
    if (!a["homeowner"]) return "Please answer whether any directors or owners are homeowners";
    return null;
  }

  function back() {
    setErr(null);
    setState((prev) => { const { err: _previousError, ...rest } = prev; return rest; });
    setStep(step - 1);
  }

  function next() {
    setErr(null);
    if (step === 0) {
      const e = amountError(amount) ?? (!reason ? "Please choose a reason" : null);
      if (e) return setErr(e);
    }
    if (step === 1) {
      const e = contactError();
      if (e) return setErr(e);
    }
    if (step === 2) {
      const e = needsError();
      if (e) return setErr(e);
    }
    setStep(step + 1);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const bErr = businessError();
    if (bErr) {
      setState((prev) => ({ ...prev, err: bErr }));
      return;
    }
    const detailErr = contactError();
    if (detailErr) {
      setState((prev) => ({ ...prev, err: detailErr }));
      return;
    }
    setState({ s: "sending" });
    const details = rq.filter((q) => a[q.id]).map((q) => `${q.label} ${q.type === "money" ? "£" : ""}${a[q.id]}`);
    try {
      const res = await submit({ data: {
        ...c, consent: c.consent as true,
        amount: `£${(parseAmount(amount) ?? 0).toLocaleString("en-GB")}`,
        funding_purpose: reasonLabel(reason),
        business_type: a["business_type"], time_trading: a["time_trading"], turnover: a["turnover"],
        message: [...details, `Homeowner: ${a["homeowner"] ?? "-"}`].join("\n"),
        source_page: "/get-funding",
      } });
      setState({ s: "done", ref: res.reference });
    } catch (x) {
      const msg = errText(x);
      setState({ s: "idle", err: msg });
    }
  }

  const contactFields = (
    <>
      <p className="rounded-xl bg-secondary p-4 text-sm">You're looking for <strong>£{(parseAmount(amount) ?? 0).toLocaleString("en-GB")}</strong> for <strong>{reasonLabel(reason)}</strong>.</p>
      <label className="block text-sm font-medium">Full name
        <input
          type="text"
          required
          value={c.full_name}
          onChange={(e) => updateContact("full_name", e.target.value)}
          className={`${field} mt-1`}
        />
      </label>
      {showCompany && (
        <div className="animate-reveal animate-in fade-in slide-in-from-top-2 duration-300 motion-reduce:animate-none">
          <label className="block text-sm font-medium">Business name
            <input
              type="text"
              required
              value={c.company}
              onChange={(e) => updateContact("company", e.target.value)}
              className={`${field} mt-1`}
            />
          </label>
        </div>
      )}
      {showEmail && (
        <div className="animate-reveal animate-in fade-in slide-in-from-top-2 duration-300 motion-reduce:animate-none">
          <label className="block text-sm font-medium">Email
            <input
              type="email"
              required
              value={c.email}
              onChange={(e) => updateContact("email", e.target.value)}
              className={`${field} mt-1`}
            />
          </label>
        </div>
      )}
      {showPhone && (
        <div className="animate-reveal animate-in fade-in slide-in-from-top-2 duration-300 motion-reduce:animate-none">
          <label className="block text-sm font-medium">Phone
            <input
              type="tel"
              required
              value={c.phone}
              onChange={(e) => updateContact("phone", e.target.value)}
              className={`${field} mt-1`}
            />
          </label>
        </div>
      )}
      <input tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={c.website_hp} onChange={(e) => setC((prev) => ({ ...prev, website_hp: e.target.value }))} />
      {showConsent && (
        <div className="space-y-4 animate-reveal animate-in fade-in slide-in-from-top-2 duration-300 motion-reduce:animate-none">
          <label className="flex gap-3 text-sm text-muted-foreground">
            <input
              type="checkbox"
              required
              checked={c.consent}
              onChange={(e) => {
                setState((prev) => { const { err: _previousError, ...next } = prev; return next; });
                setC((prev) => ({ ...prev, consent: e.target.checked }));
              }}
              className="mt-1"
            />
            <span>I agree to FundingCompany contacting me about my enquiry and processing my details in line with the <Link to="/$slug" params={{ slug: "privacy-policy" }} className="text-signal underline">privacy policy</Link> and <Link to="/$slug" params={{ slug: "terms-of-service" }} className="text-signal underline">terms of service</Link>.</span>
          </label>
        </div>
      )}
    </>
  );

  return (
    <Page>
      <PageHero eyebrow="Get funding" title="Compare business finance options in minutes" intro="Free, no obligation and no impact on your credit score. FundingCompany is a credit broker, not a lender." crumbs={crumbs} />
      <section className="container-x -mt-10 pb-20">
        <div className="mx-auto max-w-2xl rounded-3xl border bg-card p-6 shadow-xl md:p-8">
          {state.s === "done" ? (
            <Confirmation reference={state.ref!} title="Thank you — your funding request has been received">
              <p className="mt-4 text-sm text-muted-foreground">A member of our team will review your answers and contact you about routes that may suit your business. Any finance is subject to status and the lender's own checks.</p>
              <Link to="/" className="btn-ghost mt-6">Back to home</Link>
            </Confirmation>
          ) : (
            <>
              <ol className="flex gap-2" aria-label="Progress">
                {steps.map((t, i) => <li key={t} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-signal" : "bg-secondary"}`} title={t} />)}
              </ol>
              <p className="mt-3 text-xs text-muted-foreground">Step {step + 1} of 4 · {steps[step]}</p>

              {step === 0 && (
                <div className="mt-6 space-y-5">
                  <Ask q={{ id: "amount", label: "Amount you need", type: "money" }} value={amount} onChange={setAmount} />
                  <label className="block font-semibold">Reason
                    <select value={reason} onChange={(e) => { setReason(e.target.value); setA({}); }} className={`${field} mt-2 font-normal`}>
                      <option value="">Select</option>
                      {reasons.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                    </select>
                  </label>
                </div>
              )}
              {step === 1 && (
                <div className="mt-6 space-y-4">{contactFields}</div>
              )}
              {step === 2 && (
                <div className="mt-6 space-y-6">
                  {rq.map((q, i) => {
                    const isVisible = i === 0 || rq.slice(0, i).every((prevQ) => Boolean(a[prevQ.id]));
                    if (!isVisible) return null;
                    return (
                      <div
                        key={q.id}
                        className={
                          i > 0
                            ? "animate-reveal animate-in fade-in slide-in-from-top-2 duration-300 motion-reduce:animate-none"
                            : undefined
                        }
                      >
                        <Ask q={q} value={a[q.id] ?? ""} onChange={set(q.id)} />
                      </div>
                    );
                  })}
                </div>
              )}
              {step === 3 && (
                <form onSubmit={send} className="mt-6 space-y-6" noValidate>
                  {businessQuestions.map((q, i) => {
                    const isVisible = i === 0 || businessQuestions.slice(0, i).every((prevQ) => Boolean(a[prevQ.id]));
                    if (!isVisible) return null;
                    return (
                      <div
                        key={q.id}
                        className={
                          i > 0
                            ? "animate-reveal animate-in fade-in slide-in-from-top-2 duration-300 motion-reduce:animate-none"
                            : undefined
                        }
                      >
                        <Ask q={q} value={a[q.id] ?? ""} onChange={set(q.id)} />
                      </div>
                    );
                  })}
                  {state.err && <p role="alert" className="text-sm text-destructive">{state.err}</p>}
                  <div className="flex justify-between gap-3 pt-2">
                    <button type="button" onClick={back} className="btn-ghost"><ArrowLeft className="h-4 w-4" />Back</button>
                    <button
                      type="submit"
                      disabled={state.s === "sending"}
                      className="btn-primary"
                    >
                      {state.s === "sending" ? "Sending…" : "Secure funding"} <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              )}

              {step < 3 && (
                <>
                  {err && <p role="alert" className="mt-4 text-sm text-destructive">{err}</p>}
                  <div className="mt-8 flex justify-between gap-3">
                    {step > 0 ? <button type="button" onClick={back} className="btn-ghost"><ArrowLeft className="h-4 w-4" />Back</button> : <span />}
                    <button type="button" onClick={next} className="btn-primary">Continue <ArrowRight className="h-4 w-4" /></button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
        <div className="mx-auto mt-8 max-w-2xl"><RiskNotice variant="compact" /></div>
      </section>
    </Page>
  );
}
