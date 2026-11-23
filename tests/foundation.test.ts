import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  DEFAULT_HOME_BLOCKS,
  assertValidHomeBlocks,
  orderedVisibleBlocks,
} from "@/lib/home-blocks";
import { churchHour, churchToday, greetingForHour, initials, safeNextPath } from "@/lib/utils";

const fakeNow = new Date("2026-11-23T23:30:00Z");

describe("church calendar", () => {
  it("resolves the date in the church timezone, not UTC", () => {
    // 23:30 UTC is 00:30 the next day in Lagos (UTC+1). The devotional day must
    // flip to the 24th; using the device clock would show the 23rd.
    expect(churchToday("Africa/Lagos", fakeNow)).toBe("2026-11-24");
    expect(churchToday("UTC", fakeNow)).toBe("2026-11-23");
  });

  it("resolves the greeting hour in the church timezone", () => {
    expect(churchHour("Africa/Lagos", fakeNow)).toBe(0);
    expect(greetingForHour(0)).toBe("Good morning");
    expect(greetingForHour(11)).toBe("Good morning");
    expect(greetingForHour(12)).toBe("Good afternoon");
    expect(greetingForHour(16)).toBe("Good afternoon");
    expect(greetingForHour(17)).toBe("Good evening");
    expect(greetingForHour(23)).toBe("Good evening");
  });

  it("rejects nonsense hours instead of silently guessing", () => {
    expect(() => greetingForHour(24)).toThrow(RangeError);
    expect(() => greetingForHour(-1)).toThrow(RangeError);
    expect(() => greetingForHour(Number.NaN)).toThrow(RangeError);
  });
});

describe("safeNextPath", () => {
  it("accepts internal paths", () => {
    expect(safeNextPath("/prayer")).toBe("/prayer");
    expect(safeNextPath("/admin?tab=1")).toBe("/admin?tab=1");
  });

  it("rejects protocol-relative and absolute URLs", () => {
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath("/\\evil.example")).toBe("/");
    expect(safeNextPath(null)).toBe("/");
    expect(safeNextPath(undefined, "/profile")).toBe("/profile");
  });
});

describe("initials", () => {
  it("takes at most two initials and never throws on empty input", () => {
    expect(initials("Ayo Bamise")).toBe("AB");
    expect(initials("  mary  ")).toBe("M");
    expect(initials("")).toBe("?");
  });
});

describe("home blocks", () => {
  it("has unique keys and a stable order", () => {
    expect(() => assertValidHomeBlocks(DEFAULT_HOME_BLOCKS)).not.toThrow();

    const ordered = orderedVisibleBlocks();
    const positions = ordered.map((block) => block.sortOrder);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("rejects a duplicate block key", () => {
    expect(() =>
      assertValidHomeBlocks([...DEFAULT_HOME_BLOCKS, DEFAULT_HOME_BLOCKS[0]!]),
    ).toThrow(/Duplicate home block/);
  });

  it("rejects a negative sort order", () => {
    expect(() =>
      assertValidHomeBlocks([{ ...DEFAULT_HOME_BLOCKS[0]!, sortOrder: -5 }]),
    ).toThrow(/Invalid sortOrder/);
  });

  it("honours visibility", () => {
    const hidden = DEFAULT_HOME_BLOCKS.map((block) => ({ ...block, visible: false }));
    expect(orderedVisibleBlocks(hidden)).toHaveLength(0);
  });
});

describe("migrations", () => {
  const init = readFileSync(
    fileURLToPath(new URL("../supabase/migrations/20261123000100_init.sql", import.meta.url)),
    "utf8",
  );
  const identity = readFileSync(
    fileURLToPath(
      new URL("../supabase/migrations/20261123000200_identity_permissions.sql", import.meta.url),
    ),
    "utf8",
  );
  const sql = `${init}\n${identity}`;

  function createdTables(source: string): string[] {
    return [...source.matchAll(/create table public\.([a-z_]+)/g)].map((match) => match[1]!);
  }

  it("enables and forces RLS on every table it creates", () => {
    const tables = createdTables(sql);
    expect(tables.length).toBeGreaterThan(0);

    for (const table of tables) {
      expect(sql, `${table} must enable RLS`).toContain(
        `alter table public.${table} enable row level security;`,
      );
      expect(sql, `${table} must force RLS`).toContain(
        `alter table public.${table} force row level security;`,
      );
    }
  });

  it("contains no destructive statements", () => {
    // Destructive migrations require a documented backup + rollback plan.
    expect(sql).not.toMatch(/drop\s+table/i);
    expect(sql).not.toMatch(/drop\s+schema/i);
    expect(sql).not.toMatch(/truncate\s+/i);
  });

  it("has balanced dollar-quoted function bodies", () => {
    const occurrences = sql.match(/\$\$/g) ?? [];
    expect(occurrences.length % 2).toBe(0);
  });
});
