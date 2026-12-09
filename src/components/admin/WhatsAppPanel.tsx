import { useEffect, useState } from "react";
import { ArrowDown, BookOpen, Bot, MessageCircle, Save, Users } from "lucide-react";
import { adminList, adminSave } from "@/integrations/api/admin.api";
import { Button } from "@/components/ui/button";
import { field } from "@/components/EnquiryForm";
import { Badge, Card, CardHeader, Field, inputCls } from "./ui";

const knowledgeOptions: [string, string][] = [
  ["faq", "FAQs / approved answers"],
  ["guide", "Funding guides"],
  ["settings", "Bot behaviour"],
];

export function WhatsAppPanel() {
  const [flow, setFlow] = useState({
    ai_enabled: true,
    knowledge_kinds: ["faq", "guide", "settings"],
    handover_message: "Continue on WhatsApp with our team",
    team_message: "Thank you. Our team will follow up on your enquiry.",
  });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminList<typeof flow>("whatsapp-flow")
      .then((result) => {
        const data = result as typeof flow | null;
        if (data)
          setFlow({
            ai_enabled: data.ai_enabled,
            knowledge_kinds: data.knowledge_kinds,
            handover_message: data.handover_message,
            team_message: data.team_message,
          });
      })
      .catch((error) =>
        setMessage(error instanceof Error ? error.message : "Could not load flow settings."),
      );
  }, []);

  async function save() {
    setBusy(true);
    try {
      await adminSave("whatsapp-flow", { id: 1, ...flow, updated_at: new Date().toISOString() });
      setMessage("Flow saved. Applies to the next website chat message.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save flow settings.");
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Card>
        <CardHeader
          title="WhatsApp Connect"
          description="Website chat and the Funding Inbox keep working while WhatsApp Business is not connected."
          actions={<Badge tone="warning">Not connected</Badge>}
        />
        <div className="flex flex-wrap items-start gap-3 border-b bg-amber-50/60 p-4 text-sm text-amber-900">
          <MessageCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            WhatsApp Business must be connected in Lovable before live WhatsApp messaging can be
            activated. Your website chat and Funding Inbox continue to work.
          </p>
        </div>

        <div className="space-y-5 p-5">
          <section className="rounded-2xl border-l-4 border-signal bg-secondary/30 p-4">
            <h3 className="flex items-center gap-2 font-semibold">
              <Bot className="h-5 w-5 text-signal" aria-hidden="true" /> 1. FundingMate AI
            </h3>
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={flow.ai_enabled}
                onChange={(e) => setFlow({ ...flow, ai_enabled: e.target.checked })}
              />
              Enable AI answers before team handover
            </label>
          </section>

          <ArrowDown className="ml-4 h-5 w-5 text-muted-foreground" aria-hidden="true" />

          <section className="rounded-2xl border-l-4 border-signal bg-secondary/30 p-4">
            <h3 className="flex items-center gap-2 font-semibold">
              <BookOpen className="h-5 w-5 text-signal" aria-hidden="true" /> 2. Funding Knowledge
              Hub
            </h3>
            <div className="mt-3 flex flex-wrap gap-4">
              {knowledgeOptions.map(([kind, label]) => (
                <label key={kind} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={flow.knowledge_kinds.includes(kind)}
                    onChange={(e) =>
                      setFlow({
                        ...flow,
                        knowledge_kinds: e.target.checked
                          ? [...flow.knowledge_kinds, kind]
                          : flow.knowledge_kinds.filter((k) => k !== kind),
                      })
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
          </section>

          <ArrowDown className="ml-4 h-5 w-5 text-muted-foreground" aria-hidden="true" />

          <section className="rounded-2xl border-l-4 border-signal bg-secondary/30 p-4">
            <h3 className="flex items-center gap-2 font-semibold">
              <MessageCircle className="h-5 w-5 text-signal" aria-hidden="true" /> 3. Visitor
              chooses WhatsApp
            </h3>
            <Field label="Handover button label" className="mt-3">
              <input
                maxLength={100}
                value={flow.handover_message}
                onChange={(e) => setFlow({ ...flow, handover_message: e.target.value })}
                className={`${inputCls} mt-1`}
              />
            </Field>
          </section>

          <ArrowDown className="ml-4 h-5 w-5 text-muted-foreground" aria-hidden="true" />

          <section className="rounded-2xl border-l-4 border-signal bg-secondary/30 p-4">
            <h3 className="flex items-center gap-2 font-semibold">
              <Users className="h-5 w-5 text-signal" aria-hidden="true" /> 4. Funding Inbox team
            </h3>
            <Field label="Website acknowledgement when AI is paused" className="mt-3">
              <textarea
                rows={3}
                maxLength={1000}
                value={flow.team_message}
                onChange={(e) => setFlow({ ...flow, team_message: e.target.value })}
                className={`${field} mt-1`}
              />
            </Field>
          </section>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t p-4">
          <Button
            onClick={save}
            disabled={busy || !flow.handover_message.trim() || !flow.team_message.trim()}
          >
            <Save />
            {busy ? "Saving…" : "Save flow"}
          </Button>
          {message && (
            <p role="status" className="text-sm text-muted-foreground">
              {message}
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
