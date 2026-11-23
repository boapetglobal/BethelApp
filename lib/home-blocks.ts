/**
 * Default Home composition (§7 A–J).
 *
 * These are structural defaults, not content. Once the CMS is live the order
 * and visibility come from `home_blocks`; this array is what the database is
 * seeded from and what the app falls back to when no override exists.
 */

export const HOME_BLOCK_KEYS = [
  "greeting",
  "devotional",
  "verse_of_day",
  "prayer_for_day",
  "featured_sermon",
  "events",
  "quick_actions",
  "growth",
] as const;

export type HomeBlockKey = (typeof HOME_BLOCK_KEYS)[number];

export type HomeBlock = {
  key: HomeBlockKey;
  title: string;
  sortOrder: number;
  visible: boolean;
  /** Phase in which the block starts showing real data. */
  phase: number;
};

export const DEFAULT_HOME_BLOCKS: readonly HomeBlock[] = [
  { key: "greeting", title: "Greeting", sortOrder: 10, visible: true, phase: 1 },
  { key: "devotional", title: "Today's Devotional", sortOrder: 20, visible: true, phase: 2 },
  { key: "verse_of_day", title: "Verse of the Day", sortOrder: 30, visible: true, phase: 2 },
  { key: "prayer_for_day", title: "Prayer for the Day", sortOrder: 40, visible: true, phase: 4 },
  { key: "featured_sermon", title: "Featured Sermon", sortOrder: 50, visible: true, phase: 5 },
  { key: "events", title: "Upcoming Events", sortOrder: 60, visible: true, phase: 6 },
  { key: "quick_actions", title: "Quick Actions", sortOrder: 70, visible: true, phase: 1 },
  { key: "growth", title: "Spiritual Growth", sortOrder: 80, visible: true, phase: 3 },
] as const;

/** Validates a block list as stored in the CMS: unique keys, sane ordering. */
export function assertValidHomeBlocks(blocks: readonly HomeBlock[]): void {
  const keys = new Set<string>();
  for (const block of blocks) {
    if (keys.has(block.key)) throw new Error(`Duplicate home block: ${block.key}`);
    keys.add(block.key);
    if (!Number.isInteger(block.sortOrder) || block.sortOrder < 0) {
      throw new Error(`Invalid sortOrder for ${block.key}`);
    }
  }
}

export function orderedVisibleBlocks(blocks: readonly HomeBlock[] = DEFAULT_HOME_BLOCKS) {
  return [...blocks]
    .filter((block) => block.visible)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}
