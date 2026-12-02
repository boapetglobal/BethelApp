import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DevotionalForm } from "@/components/admin/devotional-form";
import { Notice } from "@/components/ui/notice";
import { getAdminAccess } from "@/lib/auth/session";
import { getForAdmin, listCategories } from "@/lib/services/devotionals";
import { churchToday } from "@/lib/utils";

export const metadata: Metadata = { title: "Edit devotional" };
export const dynamic = "force-dynamic";

export default async function EditDevotionalPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; status?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  if (!access.permissions.has("devotional:update")) {
    return (
      <Notice tone="warning" title="You cannot edit devotionals">
        <p>Your role can read this section but not change content.</p>
      </Notice>
    );
  }

  const { id } = await params;
  const [result, categories, query] = await Promise.all([
    getForAdmin(id),
    listCategories(),
    searchParams,
  ]);

  if (!result.ok) {
    return (
      <Notice tone="danger" title="This devotional could not be loaded">
        <p>{result.error}</p>
      </Notice>
    );
  }

  if (!result.data) notFound();

  const devotional = result.data;

  // The form model needs the category id, which the list select does not carry.
  const existing = {
    id: devotional.id,
    title: devotional.title,
    devotionalDate: devotional.devotionalDate,
    categoryId: devotional.categoryId,
    scriptureReference: devotional.scriptureReference,
    scriptureText: devotional.scriptureText,
    excerpt: devotional.excerpt,
    reflection: devotional.reflection,
    prayer: devotional.prayer,
    application: devotional.application,
    authorName: devotional.authorName,
    featuredImageUrl: devotional.featuredImageUrl,
    audioUrl: devotional.audioUrl,
    contentJson: devotional.contentJson,
    status: devotional.status,
    scheduledFor: devotional.scheduledFor,
  };

  const savedMessage =
    query.saved === "1"
      ? "Saved."
      : query.status
        ? `Status changed to ${query.status}.`
        : undefined;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl tracking-tight text-text">{devotional.title}</h1>
          <p className="mt-1 text-sm text-text-2">
            {devotional.slug} · last updated {new Date(devotional.updatedAt).toLocaleString("en-GB")}
          </p>
        </div>
        <div className="flex gap-3 text-sm">
          <Link href={`/devotional/${devotional.devotionalDate}`} className="font-medium text-royal hover:underline">
            View public page
          </Link>
          <Link href="/admin/devotionals" className="font-medium text-text-2 hover:text-text">
            All devotionals
          </Link>
        </div>
      </header>

      <DevotionalForm
        mode="edit"
        existing={existing}
        categories={categories}
        defaultDate={churchToday()}
        canPublish={access.permissions.has("devotional:publish")}
        canArchive={access.permissions.has("devotional:archive")}
        savedMessage={savedMessage}
      />
    </div>
  );
}
