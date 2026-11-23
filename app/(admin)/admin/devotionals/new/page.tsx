import type { Metadata } from "next";

import { DevotionalForm } from "@/components/admin/devotional-form";
import { Notice } from "@/components/ui/notice";
import { getAdminAccess } from "@/lib/auth/session";
import { listCategories } from "@/lib/services/devotionals";
import { churchToday } from "@/lib/utils";

export const metadata: Metadata = { title: "New devotional" };
export const dynamic = "force-dynamic";

export default async function NewDevotionalPage() {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  if (!access.permissions.has("devotional:create")) {
    return (
      <Notice tone="warning" title="You cannot create devotionals">
        <p>Your role is read-only for devotional content.</p>
      </Notice>
    );
  }

  const categories = await listCategories();

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl tracking-tight text-text">New devotional</h1>
        <p className="mt-1 text-sm text-text-2">
          Saves as a draft. Publishing or scheduling happens after the content is written.
        </p>
      </header>

      <DevotionalForm
        mode="create"
        categories={categories}
        defaultDate={churchToday()}
        canPublish={false}
        canArchive={false}
      />
    </div>
  );
}
