"use client";

import { useActionState, useState } from "react";

import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import type { ContentNode } from "@/lib/content/types";
import type { FormState } from "@/lib/validation/devotional";
import { saveDevotionalAction, setStatusAction } from "@/app/(admin)/admin/devotionals/actions";

type Existing = {
  id: string;
  title: string;
  devotionalDate: string;
  categoryId: string | null;
  scriptureReference: string | null;
  scriptureText: string | null;
  excerpt: string | null;
  reflection: string | null;
  prayer: string | null;
  application: string | null;
  authorName: string | null;
  featuredImageUrl: string | null;
  audioUrl: string | null;
  contentJson: ContentNode;
  status: "draft" | "scheduled" | "published" | "archived";
  scheduledFor: string | null;
};

const initial: FormState = { status: "idle" };

export function DevotionalForm({
  mode,
  existing,
  categories,
  defaultDate,
  canPublish,
  canArchive,
  savedMessage,
}: {
  mode: "create" | "edit";
  existing?: Existing;
  categories: Array<{ id: string; name: string }>;
  defaultDate: string;
  canPublish: boolean;
  canArchive: boolean;
  savedMessage?: string;
}) {
  const [saveState, saveAction, saving] = useActionState(saveDevotionalAction, initial);
  const [statusState, statusAction, statusPending] = useActionState(setStatusAction, initial);
  const [content, setContent] = useState<ContentNode>(
    existing?.contentJson ?? { type: "doc", content: [] },
  );

  const errors = saveState.fieldErrors ?? {};

  return (
    <div className="space-y-6">
      {savedMessage ? (
        <Notice tone="success" title={savedMessage}>
          <p>Changes are live on the public site according to the publication status below.</p>
        </Notice>
      ) : null}

      {saveState.status === "error" && saveState.message ? (
        <Notice tone="danger" title="Could not save">
          <p>{saveState.message}</p>
        </Notice>
      ) : null}

      {statusState.status === "error" && statusState.message ? (
        <Notice tone="danger" title="Could not change status">
          <p>{statusState.message}</p>
        </Notice>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <form action={saveAction} className="space-y-5">
          {existing ? <input type="hidden" name="id" value={existing.id} /> : null}
          <input type="hidden" name="contentJson" value={JSON.stringify(content)} />

          <div>
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              name="title"
              defaultValue={existing?.title ?? ""}
              required
              invalid={Boolean(errors.title)}
              placeholder="You will laugh last"
            />
            <FieldError>{errors.title}</FieldError>
          </div>

          <div>
            <Label htmlFor="devotionalDate">Devotional date (church calendar)</Label>
            <Input
              id="devotionalDate"
              name="devotionalDate"
              type="date"
              defaultValue={existing?.devotionalDate ?? defaultDate}
              required
              invalid={Boolean(errors.devotionalDate)}
            />
            <FieldError>{errors.devotionalDate}</FieldError>
            <p className="mt-1.5 text-sm text-text-2">
              Publication time is resolved in Africa/Lagos, not on the reader&apos;s device.
            </p>
          </div>

          <div>
            <Label htmlFor="content">Body</Label>
            <RichTextEditor initialContent={content} onChange={setContent} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ["reflection", "Reflection", existing?.reflection],
                ["prayer", "Prayer", existing?.prayer],
                ["application", "Apply it", existing?.application],
              ] as const
            ).map(([name, label, value]) => (
              <div key={name}>
                <Label htmlFor={name}>{label}</Label>
                <textarea
                  id={name}
                  name={name}
                  defaultValue={value ?? ""}
                  rows={4}
                  className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
                />
                <FieldError>{errors[name]}</FieldError>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3 border-t border-border pt-4">
            <Button type="submit" loading={saving}>
              {mode === "create" ? "Create devotional" : "Save changes"}
            </Button>
            <p className="text-xs text-text-2">
              Saving keeps the current status. Publication is a separate, deliberate step.
            </p>
          </div>
        </form>

        <aside className="space-y-4">
          {existing ? (
            <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">
                  Publication
                </h2>
                <Badge
                  tone={
                    existing.status === "published"
                      ? "success"
                      : existing.status === "scheduled"
                        ? "warning"
                        : existing.status === "archived"
                          ? "neutral"
                          : "phase"
                  }
                >
                  {existing.status}
                </Badge>
              </div>

              {existing.scheduledFor ? (
                <p className="mt-2 text-xs text-text-2">
                  Scheduled for {new Date(existing.scheduledFor).toLocaleString("en-GB")}
                </p>
              ) : null}

              <div className="mt-3 space-y-3">
                {canPublish ? (
                  <form action={statusAction}>
                    <input type="hidden" name="id" value={existing.id} />
                    <input type="hidden" name="action" value="publish" />
                    <input type="hidden" name="devotionalDate" value={existing.devotionalDate} />
                    <Button type="submit" size="sm" fullWidth loading={statusPending}>
                      Publish now
                    </Button>
                  </form>
                ) : null}

                {canPublish ? (
                  <form action={statusAction} className="space-y-2 rounded-[var(--radius-md)] border border-border p-3">
                    <input type="hidden" name="id" value={existing.id} />
                    <input type="hidden" name="action" value="schedule" />
                    <input type="hidden" name="devotionalDate" value={existing.devotionalDate} />
                    <Label htmlFor="scheduledDate">Schedule</Label>
                    <div className="flex gap-2">
                      <Input
                        id="scheduledDate"
                        name="scheduledDate"
                        type="date"
                        defaultValue={existing.devotionalDate}
                        className="text-sm"
                      />
                      <Input
                        name="scheduledTime"
                        type="time"
                        defaultValue="00:00"
                        className="w-28 text-sm"
                      />
                    </div>
                    <Button type="submit" size="sm" variant="secondary" fullWidth loading={statusPending}>
                      Schedule
                    </Button>
                  </form>
                ) : null}

                {existing.status !== "draft" ? (
                  <form action={statusAction}>
                    <input type="hidden" name="id" value={existing.id} />
                    <input type="hidden" name="action" value="draft" />
                    <input type="hidden" name="devotionalDate" value={existing.devotionalDate} />
                    <Button type="submit" size="sm" variant="ghost" fullWidth loading={statusPending}>
                      Unpublish to draft
                    </Button>
                  </form>
                ) : null}

                {canArchive && existing.status !== "archived" ? (
                  <form action={statusAction}>
                    <input type="hidden" name="id" value={existing.id} />
                    <input type="hidden" name="action" value="archive" />
                    <input type="hidden" name="devotionalDate" value={existing.devotionalDate} />
                    <Button type="submit" size="sm" variant="secondary" fullWidth loading={statusPending}>
                      Archive
                    </Button>
                  </form>
                ) : null}
              </div>
            </section>
          ) : null}

          <section className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">Details</h2>

            <div>
              <Label htmlFor="categoryId">Category</Label>
              <select
                id="categoryId"
                name="categoryId"
                defaultValue={existing?.categoryId ?? ""}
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

            <div>
              <Label htmlFor="scriptureReference">Scripture reference</Label>
              <Input
                id="scriptureReference"
                name="scriptureReference"
                defaultValue={existing?.scriptureReference ?? ""}
                placeholder="Psalm 30:5"
              />
            </div>

            <div>
              <Label htmlFor="scriptureText">Scripture text</Label>
              <textarea
                id="scriptureText"
                name="scriptureText"
                defaultValue={existing?.scriptureText ?? ""}
                rows={3}
                className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
              />
            </div>

            <div>
              <Label htmlFor="excerpt">Excerpt</Label>
              <textarea
                id="excerpt"
                name="excerpt"
                defaultValue={existing?.excerpt ?? ""}
                rows={3}
                maxLength={320}
                className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
              />
              <p className="mt-1 text-xs text-text-2">Left blank, it is generated from the body.</p>
            </div>

            <div>
              <Label htmlFor="authorName">Author / minister</Label>
              <Input
                id="authorName"
                name="authorName"
                defaultValue={existing?.authorName ?? ""}
                placeholder="Pastor …"
              />
            </div>

            <div>
              <Label htmlFor="featuredImageUrl">Artwork URL</Label>
              <Input
                id="featuredImageUrl"
                name="featuredImageUrl"
                defaultValue={existing?.featuredImageUrl ?? ""}
                placeholder="https://…"
                invalid={Boolean(errors.featuredImageUrl)}
              />
              <FieldError>{errors.featuredImageUrl}</FieldError>
            </div>

            <div>
              <Label htmlFor="audioUrl">Audio URL</Label>
              <Input
                id="audioUrl"
                name="audioUrl"
                defaultValue={existing?.audioUrl ?? ""}
                placeholder="https://…"
                invalid={Boolean(errors.audioUrl)}
              />
              <FieldError>{errors.audioUrl}</FieldError>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
