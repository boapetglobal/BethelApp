import { fromZonedTime } from "date-fns-tz";
import { z } from "zod";

import { CHURCH_TIMEZONE } from "@/lib/utils";

/**
 * Publication rules.
 *
 * A devotional belongs to a calendar date in the *church* timezone. "00:00 on
 * 24 November in Lagos" is 23:00 UTC on the 23rd. Deriving that from a device
 * clock is the classic bug this module exists to prevent (§8).
 */

export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidCalendarDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const [yearText, monthText, dayText] = value.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (!year || !month || !day) return false;

  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

/** The instant a devotional date begins in the church timezone. */
export function publicationInstant(
  date: string,
  time = "00:00",
  timeZone: string = CHURCH_TIMEZONE,
): Date {
  if (!isValidCalendarDate(date)) throw new RangeError(`Invalid date: ${date}`);
  return fromZonedTime(`${date}T${time}:00`, timeZone);
}

export type ContentState = {
  status: "draft" | "scheduled" | "published" | "archived";
  visibility: "public" | "members" | "premium" | "private";
  publishedAt: string | null;
  scheduledFor: string | null;
  expiresAt: string | null;
};

/**
 * Whether a row is readable by the public right now. The database enforces the
 * same rule in RLS; this copy exists so the UI can be honest before a query.
 */
export function isPubliclyVisible(state: ContentState, now: Date = new Date()): boolean {
  if (state.visibility !== "public") return false;
  if (state.status !== "published") return false;
  if (!state.publishedAt) return false;
  if (new Date(state.publishedAt) > now) return false;
  if (state.expiresAt && new Date(state.expiresAt) <= now) return false;
  return true;
}

/** ASCII slug that survives Yoruba diacritics. */
export function slugify(input: string, maxLength = 60): string {
  const ascii = input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!ascii) return "devotional";
  return ascii.slice(0, maxLength).replace(/-+$/g, "");
}

const urlOrPath = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) =>
      value === "" ||
      (value.startsWith("/") && !value.startsWith("//")) ||
      /^https:\/\//i.test(value),
    "Use an https:// URL or a site-relative path",
  );

export const devotionalInputSchema = z.object({
  title: z.string().trim().min(3, "Give the devotional a title").max(140),
  devotionalDate: z
    .string()
    .refine(isValidCalendarDate, "Use a real calendar date (YYYY-MM-DD)"),
  categoryId: z.string().uuid().nullish(),
  scriptureReference: z.string().trim().max(160).optional().default(""),
  scriptureText: z.string().trim().max(4000).optional().default(""),
  excerpt: z.string().trim().max(320).optional().default(""),
  reflection: z.string().trim().max(4000).optional().default(""),
  prayer: z.string().trim().max(4000).optional().default(""),
  application: z.string().trim().max(4000).optional().default(""),
  authorName: z.string().trim().max(120).optional().default(""),
  featuredImageUrl: urlOrPath.optional().default(""),
  audioUrl: urlOrPath.optional().default(""),
  contentJson: z
    .unknown()
    .refine((value) => typeof value === "object" && value !== null, "Content is malformed")
    .refine(
      (value) => JSON.stringify(value).length <= 200_000,
      "That devotional body is too large",
    ),
});

export type DevotionalInput = z.infer<typeof devotionalInputSchema>;

export const scheduleSchema = z.object({
  devotionalDate: z.string().refine(isValidCalendarDate),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM in 24-hour time")
    .default("00:00"),
});

/** Scheduled publication must be in the future; otherwise publish now. */
export function scheduleError(instant: Date, now: Date = new Date()): string | null {
  if (instant.getTime() <= now.getTime()) {
    return "That time has already passed. Publish now instead.";
  }
  return null;
}

export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string>;
};

export function formErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !result[key]) result[key] = issue.message;
  }
  return result;
}
