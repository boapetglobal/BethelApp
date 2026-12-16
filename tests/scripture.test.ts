import { describe, expect, it } from "vitest";

import {
  extractVersionHint,
  normalizeBookName,
  parseScriptureReference,
} from "@/lib/scripture";

describe("scripture references", () => {
  it("normalises book names and numeral forms", () => {
    expect(normalizeBookName("Psalm.")).toBe("psalm");
    expect(normalizeBookName("1st  John")).toBe("1 john");
    expect(normalizeBookName("First Corinthians")).toBe("1 corinthians");
    expect(normalizeBookName("III  John")).toBe("3 john");
  });

  it("parses a single verse", () => {
    expect(parseScriptureReference("Psalm 30:5")).toEqual({
      book: "psalm",
      chapter: 30,
      startVerse: 5,
      endVerse: null,
    });
  });

  it("parses a verse range with hyphen or en dash", () => {
    expect(parseScriptureReference("John 3:16-17")).toMatchObject({
      book: "john",
      chapter: 3,
      startVerse: 16,
      endVerse: 17,
    });
    expect(parseScriptureReference("1 Corinthians 13:4–8")).toMatchObject({
      book: "1 corinthians",
      chapter: 13,
      startVerse: 4,
      endVerse: 8,
    });
  });

  it("parses a whole-chapter reference", () => {
    expect(parseScriptureReference("Romans 8")).toEqual({
      book: "romans",
      chapter: 8,
      startVerse: null,
      endVerse: null,
    });
  });

  it("parses references with a translation hint", () => {
    expect(parseScriptureReference("Matthew 1:23 (KJV)")).toEqual({
      book: "matthew",
      chapter: 1,
      startVerse: 23,
      endVerse: null,
    });
    expect(extractVersionHint("Matthew 1:23 (KJV)")).toBe("KJV");
    expect(extractVersionHint("John 3:16")).toBeNull();
  });

  it("rejects text that is not a reference", () => {
    expect(parseScriptureReference("")).toBeNull();
    expect(parseScriptureReference("Read your Bible daily")).toBeNull();
    expect(parseScriptureReference("Psalm zero")).toBeNull();
  });
});
