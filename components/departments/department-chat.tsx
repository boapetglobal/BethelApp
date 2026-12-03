"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Send, Trash2 } from "lucide-react";

import {
  deleteDepartmentMessage,
  loadDepartmentMessages,
  sendDepartmentMessage,
} from "@/app/(public)/departments/actions";
import type { DepartmentMessage } from "@/lib/services/departments";
import { getBrowserClient } from "@/lib/supabase/client";
import { CHURCH_TIMEZONE } from "@/lib/utils";

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: CHURCH_TIMEZONE,
});

function formatTime(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : timeFormat.format(date);
}

function fromRow(row: Record<string, unknown>): DepartmentMessage {
  return {
    id: String(row.id),
    departmentId: String(row.department_id),
    authorId: (row.author_id as string | null) ?? null,
    authorName: String(row.author_name ?? "Member"),
    body: String(row.body),
    createdAt: String(row.created_at),
  };
}

function mergeMessages(previous: DepartmentMessage[], incoming: DepartmentMessage[]) {
  const byId = new Map(previous.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function DepartmentChat({
  departmentId,
  initialMessages,
  currentUserId,
  canPost,
  canModerate,
  readOnlyNote,
}: {
  departmentId: string;
  initialMessages: DepartmentMessage[];
  currentUserId: string | null;
  canPost: boolean;
  canModerate: boolean;
  readOnlyNote?: string;
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const latestRef = useRef<string | null>(
    initialMessages.length ? initialMessages[initialMessages.length - 1]!.createdAt : null,
  );

  useEffect(() => {
    latestRef.current = messages.length ? messages[messages.length - 1]!.createdAt : latestRef.current;
  }, [messages]);

  useEffect(() => {
    const container = scrollRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [messages.length]);

  useEffect(() => {
    const supabase = getBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`department-chat-${departmentId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "department_messages",
          filter: `department_id=eq.${departmentId}`,
        },
        (payload) => {
          const message = fromRow(payload.new as Record<string, unknown>);
          setMessages((previous) => mergeMessages(previous, [message]));
        },
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "department_messages",
          filter: `department_id=eq.${departmentId}`,
        },
        (payload) => {
          const id = (payload.old as { id?: string } | null)?.id;
          if (id) setMessages((previous) => previous.filter((message) => message.id !== id));
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [departmentId]);

  // Realtime covers normal use; polling is the safety net for flaky mobile
  // networks where the websocket silently drops.
  useEffect(() => {
    const timer = window.setInterval(async () => {
      if (document.hidden) return;
      const result = await loadDepartmentMessages(departmentId, latestRef.current);
      if (result.ok && result.messages.length) {
        setMessages((previous) => mergeMessages(previous, result.messages));
      }
    }, 20_000);
    return () => window.clearInterval(timer);
  }, [departmentId]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;

    setSending(true);
    setError(null);
    const result = await sendDepartmentMessage(departmentId, body);
    setSending(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setMessages((previous) => mergeMessages(previous, [result.message]));
    setDraft("");
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this message?")) return;
    const result = await deleteDepartmentMessage(id);
    if (!result.ok) {
      setError(result.error ?? "Could not delete the message.");
      return;
    }
    setMessages((previous) => previous.filter((message) => message.id !== id));
  }

  return (
    <section className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
      <header className="flex items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
        <h2 className="text-sm font-semibold text-text">Department chat</h2>
        <span className="text-[0.65rem] text-text-2">
          {messages.length} {messages.length === 1 ? "message" : "messages"}
        </span>
      </header>

      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        className="max-h-[24rem] min-h-28 overflow-y-auto px-3 py-3"
      >
        {messages.length === 0 ? (
          <p className="py-8 text-center text-sm text-text-2">
            No messages yet. Say hello to the team.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {messages.map((message) => {
              const own = message.authorId === currentUserId;
              return (
                <li key={message.id} className={own ? "flex justify-end" : "flex justify-start"}>
                  <div
                    className={
                      own
                        ? "max-w-[85%] rounded-2xl rounded-br-sm bg-royal px-3 py-2 text-white"
                        : "max-w-[85%] rounded-2xl rounded-bl-sm bg-surface-2 px-3 py-2 text-text"
                    }
                  >
                    <div
                      className={
                        own
                          ? "flex items-center gap-2 text-[0.6rem] text-white/70"
                          : "flex items-center gap-2 text-[0.6rem] text-text-2"
                      }
                    >
                      <span className="font-semibold">{own ? "You" : message.authorName}</span>
                      <span className="tabular-nums">{formatTime(message.createdAt)}</span>
                      {own || canModerate ? (
                        <button
                          type="button"
                          onClick={() => remove(message.id)}
                          aria-label="Delete message"
                          className={
                            own
                              ? "ml-auto rounded-full p-0.5 hover:bg-white/15"
                              : "ml-auto rounded-full p-0.5 hover:bg-surface"
                          }
                        >
                          <Trash2 aria-hidden="true" className="size-3" />
                        </button>
                      ) : null}
                    </div>
                    <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed">
                      {message.body}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {canPost ? (
        <form onSubmit={send} className="flex items-center gap-2 border-t border-border p-2.5">
          <label htmlFor={`message-${departmentId}`} className="sr-only">
            Message the department
          </label>
          <input
            id={`message-${departmentId}`}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={2000}
            placeholder="Message the team…"
            className="min-h-10 min-w-0 flex-1 rounded-full border border-border-strong bg-bg px-3 text-sm text-text placeholder:text-text-2 focus:outline-none focus:ring-2 focus:ring-royal/30"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            aria-label="Send message"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-royal text-white transition-colors hover:bg-royal-ink disabled:opacity-50"
          >
            <Send aria-hidden="true" className="size-4" />
          </button>
        </form>
      ) : readOnlyNote ? (
        <p className="border-t border-border px-3.5 py-2.5 text-xs text-text-2">{readOnlyNote}</p>
      ) : null}

      {error ? (
        <p role="alert" className="px-3.5 pb-2.5 text-xs text-danger-ink">
          {error}
        </p>
      ) : null}
    </section>
  );
}
