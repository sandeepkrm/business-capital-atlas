import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { adminList, adminSave } from "@/integrations/api/admin.api";
import { Card, CardHeader, Field, inputCls } from "./ui";

const fields = [
  ["company_name", "Registered company name"],
  ["trading_name", "Trading name"],
  ["company_number", "Company number"],
  ["registered_address", "Registered office address"],
  ["fca_status", "FCA status (e.g. Authorised and regulated)"],
  ["fca_number", "FCA firm reference number"],
  ["principal_firm", "Principal firm (if appointed representative)"],
  ["phone", "Phone"],
  ["email", "Email"],
  ["company_history", "Company history"],
  ["company_services", "Our services"],
] as const;

const socials = [
  ["linkedin", "LinkedIn"],
  ["x", "X (Twitter)"],
  ["facebook", "Facebook"],
  ["instagram", "Instagram"],
  ["youtube", "YouTube"],
] as const;

export function CompanyPanel() {
  const [v, setV] = useState<Record<string, string>>({});
  const [social, setSocial] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    adminList<Record<string, unknown>>("company").then((result) => {
      const data = result as Record<string, unknown> | null;
      if (!data) return;
      const { social: s, ...rest } = data as Record<string, unknown>;
      setV(Object.fromEntries(Object.entries(rest).map(([k, x]) => [k, (x as string) ?? ""])));
      setSocial((s as Record<string, string>) ?? {});
    });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const row: Record<string, unknown> = { id: 1, social, updated_at: new Date().toISOString() };
    for (const [k] of fields) row[k] = v[k]?.trim() || null;
    try {
      await adminSave("company", row);
      setMsg(
        "Saved. Company information appears on Legal and About; history and services appear on About.",
      );
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Could not save company information.");
    }
  }

  return (
    <form onSubmit={save} className="mx-auto max-w-5xl space-y-6">
      <Card>
        <CardHeader
          title="Company & legal details"
          description="Shown in the footer and on the Legal page. To write your own Legal or About page, create a page in “Pages” with the slug legal or about — it replaces the default."
        />
        <div className="grid gap-4 p-5 md:grid-cols-2">
          {fields.map(([k, l]) => (
            <Field
              key={k}
              label={l}
              className={
                k === "registered_address" || k === "company_history" || k === "company_services"
                  ? "md:col-span-2"
                  : ""
              }
            >
              {k === "company_history" || k === "company_services" ? (
                <textarea
                  rows={4}
                  value={v[k] ?? ""}
                  onChange={(e) => setV({ ...v, [k]: e.target.value })}
                  className={inputCls}
                />
              ) : (
                <input
                  value={v[k] ?? ""}
                  onChange={(e) => setV({ ...v, [k]: e.target.value })}
                  className={inputCls}
                />
              )}
            </Field>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Social media links"
          description="Displayed in the footer. Only links with a value appear on the site."
        />
        <div className="grid gap-4 p-5 md:grid-cols-2">
          {socials.map(([k, l]) => (
            <Field key={k} label={l}>
              <input
                type="url"
                value={social[k] ?? ""}
                onChange={(e) => setSocial({ ...social, [k]: e.target.value })}
                placeholder="https://"
                className={inputCls}
              />
            </Field>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="WhatsApp Connect"
          description="Visitors chatting with FundingMate AI can hand over to this number. Handovers appear in the Funding Inbox."
        />
        <div className="p-5">
          <Field label="WhatsApp Business number (international format, e.g. 447700900123)">
            <input
              inputMode="numeric"
              value={social["whatsapp"] ?? ""}
              onChange={(e) =>
                setSocial({ ...social, whatsapp: e.target.value.replace(/\D/g, "") })
              }
              placeholder="447700900123"
              className={`${inputCls} max-w-sm`}
            />
          </Field>
        </div>
      </Card>

      <div className="sticky bottom-4 flex flex-wrap items-center gap-3 rounded-2xl border bg-card/95 p-3 shadow-lg backdrop-blur">
        <button className="btn-primary !py-2">
          <Save className="h-4 w-4" aria-hidden="true" /> Save details
        </button>
        {msg && (
          <p role="status" className="text-sm text-muted-foreground">
            {msg}
          </p>
        )}
      </div>
    </form>
  );
}
