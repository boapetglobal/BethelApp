import "server-only";

import { cache } from "react";

import { CHURCH } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { CHURCH_TIMEZONE } from "@/lib/utils";

export const HOME_SECTION_KEYS = [
  "greeting",
  "devotional",
  "announcement",
  "testimony",
  "continue",
  "quick_actions",
  "explore",
  "church_life",
  "watch",
] as const;

export type HomeSectionKey = (typeof HOME_SECTION_KEYS)[number];
export type HomeSections = Record<HomeSectionKey, boolean>;

export const HOME_SECTION_LABELS: Record<HomeSectionKey, string> = {
  greeting: "Greeting and avatar",
  devotional: "Today's devotional card",
  announcement: "Announcement banner",
  testimony: "Testimony invitation",
  continue: "Continue listening",
  quick_actions: "Quick actions row",
  explore: "Explore row",
  church_life: "Church life row",
  watch: "Watch (YouTube)",
};

const DEFAULT_SECTIONS: HomeSections = {
  greeting: true,
  devotional: true,
  announcement: true,
  testimony: true,
  continue: true,
  quick_actions: true,
  explore: true,
  church_life: true,
  watch: true,
};

export type ChurchProfile = {
  identity: string;
  motto: string;
  supportEmail: string;
  timezone: string;
};

const DEFAULT_PROFILE: ChurchProfile = {
  identity: CHURCH.identity,
  motto: CHURCH.motto,
  supportEmail: "",
  timezone: CHURCH_TIMEZONE,
};

function asText(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

export const getChurchProfile = cache(async (): Promise<ChurchProfile> => {
  const supabase = await createClient();
  if (!supabase) return DEFAULT_PROFILE;

  const { data } = await supabase
    .from("app_settings")
    .select("key, value")
    .in("key", ["church_identity", "church_motto", "support_email", "church_timezone"]);

  const settings = new Map(
    ((data ?? []) as Array<Record<string, unknown>>).map((row) => [
      String(row.key),
      row.value,
    ]),
  );

  return {
    identity: asText(settings.get("church_identity"))?.trim() || DEFAULT_PROFILE.identity,
    motto: asText(settings.get("church_motto"))?.trim() || DEFAULT_PROFILE.motto,
    supportEmail: asText(settings.get("support_email"))?.trim() ?? "",
    timezone: asText(settings.get("church_timezone"))?.trim() || DEFAULT_PROFILE.timezone,
  };
});

export const getHomeSections = cache(async (): Promise<HomeSections> => {
  const supabase = await createClient();
  if (!supabase) return DEFAULT_SECTIONS;

  const { data } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", "home_sections")
    .maybeSingle();

  const stored = data?.value;
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
    return DEFAULT_SECTIONS;
  }

  const record = stored as Record<string, unknown>;
  const sections = { ...DEFAULT_SECTIONS };
  for (const key of HOME_SECTION_KEYS) {
    if (typeof record[key] === "boolean") {
      sections[key] = record[key] as boolean;
    }
  }
  return sections;
});
