"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { createJournalEntry, submitPrayerRequest } from "@/app/(public)/prayer/actions";
import type { FormState } from "@/lib/validation/prayer";

const initial: FormState = { status: "idle" };

export function JournalForm({ categories }: { categories: Array<{ id: string; name: string }> }) {
  const [state, action, pending] = useActionState(createJournalEntry, initial);

  return (
    <form action={action} className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
      <div>
        <Label htmlFor="journal-title">What are you praying about?</Label>
        <Input id="journal-title" name="title" required placeholder="e.g. Wisdom for a decision" />
        <FieldError>{state.fieldErrors?.title}</FieldError>
      </div>
      <div>
        <Label htmlFor="journal-body">Details (optional)</Label>
        <textarea
          id="journal-body"
          name="body"
          rows={3}
          className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
        />
      </div>
      <div>
        <Label htmlFor="journal-category">Category</Label>
        <select
          id="journal-category"
          name="categoryId"
          className="min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 text-sm text-text"
        >
          <option value="">No category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      {state.status === "error" && state.message ? (
        <Notice tone="danger" title="Could not save">
          <p>{state.message}</p>
        </Notice>
      ) : null}
      {state.status === "success" && state.message ? (
        <Notice tone="success" title="Saved">
          <p>{state.message}</p>
        </Notice>
      ) : null}

      <div className="flex items-center gap-3">
        <Button type="submit" loading={pending}>
          Add to journal
        </Button>
        <p className="text-xs text-text-2">Private. No administrator can read this.</p>
      </div>
    </form>
  );
}

export function PrayerRequestForm({ categories }: { categories: Array<{ id: string; name: string }> }) {
  const [state, action, pending] = useActionState(submitPrayerRequest, initial);
  const [anonymous, setAnonymous] = useState(false);

  return (
    <form action={action} className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
      <div>
        <Label htmlFor="request-title">Request title</Label>
        <Input id="request-title" name="title" required maxLength={160} />
        <FieldError>{state.fieldErrors?.title}</FieldError>
      </div>

      {/* Honeypot: hidden from people, irresistible to naive bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="company">Company</label>
        <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div>
        <Label htmlFor="request-body">How can we pray?</Label>
        <textarea
          id="request-body"
          name="body"
          rows={4}
          required
          maxLength={8000}
          className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
        />
        <FieldError>{state.fieldErrors?.body}</FieldError>
      </div>
      <div>
        <Label htmlFor="request-category">Category</Label>
        <select
          id="request-category"
          name="categoryId"
          className="min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 text-sm text-text"
        >
          <option value="">No category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="space-y-2 rounded-[var(--radius-md)] border border-border p-3">
        <legend className="px-1 text-xs font-medium uppercase tracking-[0.12em] text-text-2">
          Privacy
        </legend>
        <label className="flex items-start gap-2 text-sm text-text">
          <input type="checkbox" name="isAnonymous" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} className="mt-1" />
          <span>Send anonymously — my name is not shown to the prayer team</span>
        </label>
        <label className="flex items-start gap-2 text-sm text-text">
          <input type="checkbox" name="isConfidential" className="mt-1" />
          <span>Confidential — for the prayer team only, not for publication</span>
        </label>
        <label className="flex items-start gap-2 text-sm text-text">
          <input type="checkbox" name="wantsFollowUp" className="mt-1" />
          <span>I would like someone to follow up with me</span>
        </label>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="contactName">Your name (optional)</Label>
          <Input id="contactName" name="contactName" autoComplete="name" disabled={anonymous} />
        </div>
        <div>
          <Label htmlFor="contactEmail">Email (optional)</Label>
          <Input id="contactEmail" name="contactEmail" type="email" autoComplete="email" disabled={anonymous} />
          <FieldError>{state.fieldErrors?.contactEmail}</FieldError>
        </div>
      </div>

      <label className="flex items-start gap-2 text-sm text-text">
        <input type="checkbox" name="consent" required className="mt-1" />
        <span>
          I consent to Christ Mission at Bethel International Ministry storing this request and
          sharing it with the prayer team.
        </span>
      </label>
      <FieldError>{state.fieldErrors?.consent}</FieldError>

      {state.status === "error" && state.message ? (
        <Notice tone="danger" title="Could not send">
          <p>{state.message}</p>
        </Notice>
      ) : null}
      {state.status === "success" && state.message ? (
        <Notice tone="success" title="Received">
          <p>{state.message}</p>
        </Notice>
      ) : null}

      <Button type="submit" loading={pending}>
        Send request
      </Button>
    </form>
  );
}
