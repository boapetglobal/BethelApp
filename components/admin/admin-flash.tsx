"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, X } from "lucide-react";

const TITLES: Record<string, Record<string, string>> = {
  events: {
    created: "Event created.",
    published: "Event published.",
    updated: "Event updated.",
    unpublished: "Event unpublished.",
    deleted: "Event deleted.",
  },
  departments: {
    approve: "Member approved.",
    decline: "Request declined.",
    suspend: "Member suspended.",
    reactivate: "Member restored.",
    remove: "Member removed.",
    promote: "Leader assigned.",
    demote: "Leader role removed.",
    department: "Department updated.",
    created: "Department created.",
  },
  members: {
    granted: "Role granted.",
    revoked: "Role removed.",
  },
  settings: {
    profile: "Church wording saved.",
    layout: "Home layout saved.",
  },
  "reading-plans": {
    created: "Reading plan created.",
    updated: "Reading plan updated.",
    day: "Reading plan day saved.",
  },
  "prayer-requests": {
    status: "Prayer request updated.",
    assigned: "Prayer request assigned.",
    notes: "Notes saved.",
  },
  appointments: {
    "1": "Appointment updated.",
    saved: "Appointment updated.",
    confirmed: "Appointment confirmed.",
    declined: "Appointment declined.",
    completed: "Appointment completed.",
    cancelled: "Appointment cancelled.",
    pending: "Appointment updated.",
  },
  devotionals: {
    "1": "Devotional saved.",
    created: "Devotional created.",
    updated: "Devotional updated.",
    published: "Devotional published.",
    scheduled: "Devotional scheduled.",
    deleted: "Devotional deleted.",
  },
  sermons: {
    created: "Sermon created.",
    updated: "Sermon updated.",
    published: "Sermon published.",
    deleted: "Sermon deleted.",
  },
  hymns: {
    created: "Hymn created.",
    updated: "Hymn updated.",
    published: "Hymn published.",
    deleted: "Hymn deleted.",
  },
  announcements: {
    created: "Announcement created.",
    updated: "Announcement updated.",
    published: "Announcement published.",
    deleted: "Announcement deleted.",
  },
  courses: {
    created: "Course created.",
    updated: "Course updated.",
    published: "Course published.",
    deleted: "Course deleted.",
    lesson: "Lesson saved.",
  },
};

function messageFor(pathname: string, key: string, fromDone: boolean) {
  const section = pathname.split("/").filter(Boolean)[1] ?? "";

  if (section === "testimonies" && fromDone) {
    return {
      title: key === "publish" ? "Testimony published." : "Testimony rejected.",
      body: "The change is live.",
    };
  }

  const title = TITLES[section]?.[key];
  return {
    title: title ?? `${key.replace(/[_-]+/g, " ").replace(/^\w/, (c) => c.toUpperCase())}.`,
    body: "The change is live.",
  };
}

export function AdminFlash() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const saved = searchParams.get("saved");
  const done = searchParams.get("done");
  const key = saved ?? done;
  const [visible, setVisible] = useState(Boolean(key));

  const dismiss = useCallback(() => {
    setVisible(false);
    const params = new URLSearchParams(searchParams.toString());
    params.delete("saved");
    params.delete("done");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  useEffect(() => {
    setVisible(Boolean(key));
    if (!key) return;
    const timer = window.setTimeout(dismiss, 4000);
    return () => window.clearTimeout(timer);
  }, [key, pathname, dismiss]);

  if (!visible || !key) return null;

  const message = messageFor(pathname, key, Boolean(done));

  return (
    <div
      role="presentation"
      onClick={dismiss}
      className="fixed inset-0 z-50 flex items-center justify-center bg-bg/60 p-4 backdrop-blur-sm"
    >
      <div
        role="status"
        aria-live="polite"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--success)_45%,transparent)] bg-surface p-4 shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--success)_14%,transparent)] text-success-ink">
            <Check aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-text">{message.title}</p>
            <p className="mt-1 text-sm text-text-2">{message.body}</p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss"
            className="shrink-0 rounded-full p-1 text-text-2 hover:bg-surface-2 hover:text-text"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

