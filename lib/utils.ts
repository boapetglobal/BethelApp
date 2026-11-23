import { clsx, type ClassValue } from "clsx";
import { formatInTimeZone } from "date-fns-tz";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * The church timezone is a server-side fact, not a device preference.
 * `app_settings.church_timezone` overrides this once the database is live
 * (Phase 2); this constant is the bootstrap default from the specification.
 */
export const CHURCH_TIMEZONE = process.env.NEXT_PUBLIC_CHURCH_TIMEZONE || "Africa/Lagos";

/** Calendar date in the church timezone, as `yyyy-MM-dd`. Never uses the device clock. */
export function churchToday(timeZone: string = CHURCH_TIMEZONE, now: Date = new Date()) {
  return formatInTimeZone(now, timeZone, "yyyy-MM-dd");
}

export function churchHour(timeZone: string = CHURCH_TIMEZONE, now: Date = new Date()) {
  return Number(formatInTimeZone(now, timeZone, "H"));
}

export type Greeting = "Good morning" | "Good afternoon" | "Good evening";

export function greetingForHour(hour: number): Greeting {
  if (!Number.isFinite(hour) || hour < 0 || hour > 23) {
    throw new RangeError("greetingForHour expects an integer hour between 0 and 23");
  }
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  if (parts.length === 0) return "?";
  return parts.map((part) => part.charAt(0).toUpperCase()).join("");
}

/** "Mon, 23 Nov" — list format. Detail pages use the long format. */
export function formatListDate(date: Date | string, timeZone: string = CHURCH_TIMEZONE) {
  return formatInTimeZone(date, timeZone, "EEE, d MMM");
}

/** "23 November 2026" — detail format. */
export function formatLongDate(date: Date | string, timeZone: string = CHURCH_TIMEZONE) {
  return formatInTimeZone(date, timeZone, "d MMMM yyyy");
}

/**
 * Guards user-supplied redirect targets. Only same-origin absolute paths are
 * accepted, which closes the open-redirect hole in `?next=`.
 */
export function safeNextPath(value: string | null | undefined, fallback = "/"): string {
  if (!value) return fallback;
  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
