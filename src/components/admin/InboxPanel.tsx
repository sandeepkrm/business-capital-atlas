import { useEffect, useMemo, useState } from "react";
import { MessageSquare, Send, UserRound } from "lucide-react";
import { chatApi } from "@/integrations/api/chat.api";
import { field } from "@/components/EnquiryForm";
import {
  Badge,
  Card,
  CardHeader,
  FilterSelect,
  Pagination,
  SearchInput,
  StatusDot,
  statusLabel,
  statusTone,
  usePagination,
} from "./ui";

type Convo = {
  id: string;
  status: string;
  page: string | null;
  created_at: string;
  last_message_at: string;
};
type Msg = {
  id: string;
  conversation_id: string;
  role: string;
  content: string;
  created_at: string;
};

const statusOptions = ["open", "agent", "whatsapp", "closed"];

const when = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
};

export function InboxPanel() {
  const [convos, setConvos] = useState<Convo[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [reply, setReply] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");

  const loadConvos = () =>
    chatApi
      .conversations()
      .then(({ data }) => setConvos(data))
      .catch(() => undefined);
  const loadMsgs = (id: string) =>
    chatApi
      .messages(id)
      .then(({ data }) => setMsgs(data))
      .catch(() => undefined);

  useEffect(() => {
    void loadConvos();
    const timer = window.setInterval(() => {
      void loadConvos();
      if (active) void loadMsgs(active);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [active]);

  useEffect(() => {
    if (active) void loadMsgs(active);
  }, [active]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return [...convos]
      .filter((c) => (status === "all" ? true : c.status === status))
      .filter((c) => {
        if (!needle) return true;
        return [c.id, c.status, c.page]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(needle));
      })
      .sort(
        (a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime(),
      );
  }, [convos, q, status]);

  const pager = usePagination(filtered, { perPage: 10, resetKey: `${q}|${status}` });

  const current = convos.find((c) => c.id === active);

  async function setActiveStatus(next: string) {
    if (!active) return;
    await chatApi.status(active, next);
    await loadConvos();
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!active || !reply.trim()) return;
    await chatApi.reply(active, reply.trim());
    setReply("");
    await Promise.all([loadMsgs(active), loadConvos()]);
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Card className="flex max-h-[78vh] flex-col">
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              Funding Inbox
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-signal">
                <StatusDot /> live
              </span>
            </span>
          }
          description={`${convos.length} conversations · refreshes every 3 seconds`}
        />
        <div className="space-y-3 border-b p-4">
          <SearchInput
            value={q}
            onChange={setQ}
            placeholder="Search by reference, page or status"
          />
          <FilterSelect
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All statuses" },
              ...statusOptions.map((s) => ({ value: s, label: statusLabel(s) })),
            ]}
          />
        </div>
        <ul className="flex-1 divide-y overflow-y-auto">
          {pager.visible.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setActive(c.id)}
                aria-current={active === c.id ? "true" : undefined}
                className={`block w-full p-4 text-left text-sm transition hover:bg-secondary/60 ${
                  active === c.id ? "bg-secondary" : ""
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold">Visitor {c.id.slice(0, 6).toUpperCase()}</span>
                  <Badge tone={statusTone(c.status)}>{statusLabel(c.status)}</Badge>
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {when(c.last_message_at)}
                  {c.page ? ` · ${c.page}` : ""}
                </span>
              </button>
            </li>
          ))}
          {!pager.visible.length && (
            <li className="p-6 text-sm text-muted-foreground">
              {convos.length ? "No conversations match these filters." : "No chats yet."}
            </li>
          )}
        </ul>
        <Pagination pager={pager} label="conversations" />
      </Card>

      <Card className="flex max-h-[78vh] min-h-[28rem] flex-col">
        {!current ? (
          <div className="grid flex-1 place-items-center p-8 text-center text-muted-foreground">
            <div>
              <MessageSquare className="mx-auto h-8 w-8" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium">Select a conversation to read and reply.</p>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
              <div>
                <p className="font-display text-base font-semibold">
                  Visitor {current.id.slice(0, 6).toUpperCase()}
                </p>
                <p className="text-xs text-muted-foreground">
                  {statusLabel(current.status)} · last message {when(current.last_message_at)}
                  {current.page ? ` · ${current.page}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-sm">
                <button
                  type="button"
                  onClick={() =>
                    void setActiveStatus(current.status === "agent" ? "open" : "agent")
                  }
                  className="rounded-full border px-3 py-1.5 font-semibold hover:bg-secondary"
                >
                  {current.status === "agent" ? "Hand back to AI" : "Take over from AI"}
                </button>
                <button
                  type="button"
                  onClick={() => void setActiveStatus("closed")}
                  className="rounded-full border px-3 py-1.5 font-semibold hover:bg-secondary"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-4 text-sm">
              {current.status === "whatsapp" && (
                <p className="rounded-xl bg-accent/30 p-3 text-xs">
                  This visitor moved to WhatsApp. Look for a message quoting reference{" "}
                  <b>{current.id.slice(0, 6).toUpperCase()}</b> in your WhatsApp Business app — the
                  chat history below gives you the context.
                </p>
              )}
              {msgs.map((m) =>
                m.role === "system" ? (
                  <p key={m.id} className="py-1 text-center text-xs text-muted-foreground">
                    — {m.content} —
                  </p>
                ) : (
                  <div
                    key={m.id}
                    className={`max-w-[85%] rounded-2xl px-4 py-2 ${
                      m.role === "user"
                        ? "bg-secondary"
                        : m.role === "agent"
                          ? "ml-auto bg-ink text-ink-foreground"
                          : "ml-auto border bg-card"
                    }`}
                  >
                    <p className="mb-1 flex items-center gap-1 text-xs opacity-60">
                      {m.role === "user" ? (
                        <>
                          <UserRound className="h-3 w-3" aria-hidden="true" /> Visitor
                        </>
                      ) : m.role === "agent" ? (
                        "You (team)"
                      ) : (
                        "FundingMate AI"
                      )}{" "}
                      · {new Date(m.created_at).toLocaleTimeString("en-GB")}
                    </p>
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  </div>
                ),
              )}
              {!msgs.length && (
                <p className="text-sm text-muted-foreground">No messages loaded yet.</p>
              )}
            </div>
            <form onSubmit={send} className="flex flex-wrap gap-2 border-t p-3">
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Reply as the FundingCompany team (pauses the AI)…"
                className={`${field} min-w-0 flex-1`}
              />
              <button className="btn-primary !px-5 !py-2.5" disabled={!reply.trim()}>
                <Send className="h-4 w-4" aria-hidden="true" /> Send
              </button>
            </form>
          </>
        )}
      </Card>
    </div>
  );
}
