"use client";

import { useState, useTransition, type ReactNode } from "react";

import {
  saveVerseNote,
  toggleHighlight,
  toggleVerseBookmark,
} from "@/app/(public)/bible/actions";

type Props = {
  versionId: string;
  bookId: string;
  chapter: number;
  verse: number;
  text: string;
  highlighted: boolean;
  bookmarked: boolean;
  note: string | null;
  signedIn: boolean;
  allowCopy: boolean;
  children: ReactNode;
};

export function VerseActions({
  versionId,
  bookId,
  chapter,
  verse,
  text,
  highlighted,
  bookmarked,
  note,
  signedIn,
  allowCopy,
  children,
}: Props) {
  const [open, setOpen] = useState(false);
  const [isHighlighted, setHighlighted] = useState(highlighted);
  const [nextColor, setNextColor] = useState("gold");
  const [isBookmarked, setBookmarked] = useState(bookmarked);
  const [noteText, setNoteText] = useState(note ?? "");
  const [editingNote, setEditingNote] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const ref = { versionId, bookId, chapter, verse };

  return (
    <div
      className={`relative rounded-[var(--radius-sm)] transition-colors ${
        isHighlighted ? "bg-[color-mix(in_srgb,var(--gold)_22%,transparent)]" : ""
      }`}
    >
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1">{children}</div>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={`Actions for verse ${verse}`}
          className="mt-1 shrink-0 rounded-full px-1.5 text-xs leading-none text-text-2 opacity-60 transition-opacity hover:bg-surface-2 hover:opacity-100 focus-visible:opacity-100"
        >
          ⋯
        </button>
      </div>

      {open ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-2 rounded-[var(--radius-sm)] border border-border bg-surface px-2 py-2 text-xs">
          {signedIn ? (
            <>
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    const result = await toggleHighlight(ref, nextColor);
                    if (!result.ok) setMessage(result.error);
                    else setHighlighted(Boolean(result.highlighted));
                  })
                }
                className="min-h-8 rounded-full border border-border-strong px-2.5 text-text-2 hover:bg-surface-2"
              >
                {isHighlighted ? "Remove highlight" : "Highlight"}
              </button>

              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    const result = await toggleVerseBookmark(ref);
                    if (!result.ok) setMessage(result.error);
                    else setBookmarked(Boolean(result.bookmarked));
                  })
                }
                className="min-h-8 rounded-full border border-border-strong px-2.5 text-text-2 hover:bg-surface-2"
              >
                {isBookmarked ? "Bookmarked" : "Bookmark"}
              </button>

              <button
                type="button"
                onClick={() => setEditingNote((value) => !value)}
                className="min-h-8 rounded-full border border-border-strong px-2.5 text-text-2 hover:bg-surface-2"
              >
                {noteText ? "Edit note" : "Add note"}
              </button>
            </>
          ) : (
            <a href="/login" className="min-h-8 rounded-full border border-border-strong px-2.5 py-1.5 text-text-2 hover:bg-surface-2">
              Sign in to highlight, bookmark or note
            </a>
          )}

          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(`${verse} ${text}`);
                setMessage("Verse copied");
              } catch {
                setMessage("Could not copy");
              }
            }}
            className="min-h-8 rounded-full border border-border-strong px-2.5 text-text-2 hover:bg-surface-2"
            disabled={!allowCopy}
          >
            {allowCopy ? "Copy" : "Locked—proxied version"}
          </button>

          {message ? <span className="text-text-2">{message}</span> : null}
        </div>
      ) : null}

      {editingNote && signedIn ? (
        <div className="mt-1.5 space-y-2 rounded-[var(--radius-sm)] border border-border bg-surface p-2">
          <label htmlFor={`note-${verse}`} className="sr-only">
            Note for verse {verse}
          </label>
          <textarea
            id={`note-${verse}`}
            value={noteText}
            onChange={(event) => setNoteText(event.target.value)}
            rows={3}
            maxLength={4000}
            placeholder="Your private note on this verse"
            className="w-full rounded-[var(--radius-sm)] border border-border-strong bg-surface px-2 py-1.5 text-sm text-text"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await saveVerseNote(ref, noteText);
                  if (!result.ok) setMessage(result.error);
                  else {
                    setMessage("Note saved");
                    setEditingNote(false);
                  }
                })
              }
              className="min-h-8 rounded-full bg-royal px-3 text-xs font-medium text-white hover:bg-royal-ink disabled:opacity-60"
            >
              Save note
            </button>
            <span className="text-xs text-text-2">Only you can see this.</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
