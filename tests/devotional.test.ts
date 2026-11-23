import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ContentRenderer } from "@/lib/content/render";
import { documentText, excerptFromText, wordCount } from "@/lib/content/types";
import {
  devotionalInputSchema,
  isPubliclyVisible,
  isValidCalendarDate,
  publicationInstant,
  slugify,
} from "@/lib/validation/devotional";

describe("publication calendar", () => {
  it("resolves midnight in Lagos to 23:00 UTC the day before", () => {
    const instant = publicationInstant("2026-11-24", "00:00", "Africa/Lagos");
    expect(instant.toISOString()).toBe("2026-11-23T23:00:00.000Z");
  });

  it("rejects impossible dates rather than rolling them over", () => {
    expect(isValidCalendarDate("2026-02-30")).toBe(false);
    expect(isValidCalendarDate("2026-13-01")).toBe(false);
    expect(isValidCalendarDate("24-11-2026")).toBe(false);
    expect(isValidCalendarDate("2026-02-28")).toBe(true);
    expect(isValidCalendarDate("2028-02-29")).toBe(true);
  });
});

describe("visibility", () => {
  const now = new Date("2026-11-24T10:00:00Z");
  const base = {
    status: "published" as const,
    visibility: "public" as const,
    publishedAt: "2026-11-23T23:00:00Z",
    scheduledFor: null,
    expiresAt: null,
  };

  it("shows a published public devotional", () => {
    expect(isPubliclyVisible(base, now)).toBe(true);
  });

  it("hides drafts and scheduled rows", () => {
    expect(isPubliclyVisible({ ...base, status: "draft" }, now)).toBe(false);
    expect(isPubliclyVisible({ ...base, status: "scheduled" }, now)).toBe(false);
  });

  it("hides a row whose publication time has not arrived", () => {
    expect(isPubliclyVisible({ ...base, publishedAt: "2026-11-25T00:00:00Z" }, now)).toBe(false);
  });

  it("hides expired and non-public rows", () => {
    expect(isPubliclyVisible({ ...base, expiresAt: "2026-11-24T09:00:00Z" }, now)).toBe(false);
    expect(isPubliclyVisible({ ...base, visibility: "premium" }, now)).toBe(false);
  });
});

describe("slugs", () => {
  it("strips Yoruba diacritics instead of producing garbage", () => {
    expect(slugify("Ọjọ́ Àtàpẹ́")).toBe("ojo-atape");
  });

  it("never returns an empty slug", () => {
    expect(slugify("!!!")).toBe("devotional");
  });
});

describe("input validation", () => {
  it("accepts a minimal draft", () => {
    const parsed = devotionalInputSchema.safeParse({
      title: "You will laugh last",
      devotionalDate: "2026-11-24",
      contentJson: { type: "doc", content: [] },
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects a bad date and a missing body", () => {
    const badDate = devotionalInputSchema.safeParse({
      title: "Test",
      devotionalDate: "2026-02-30",
      contentJson: { type: "doc" },
    });
    expect(badDate.success).toBe(false);

    const missingBody = devotionalInputSchema.safeParse({
      title: "Test",
      devotionalDate: "2026-11-24",
      contentJson: null,
    });
    expect(missingBody.success).toBe(false);
  });

  it("refuses javascript: artwork URLs", () => {
    const parsed = devotionalInputSchema.safeParse({
      title: "Test title",
      devotionalDate: "2026-11-24",
      contentJson: { type: "doc" },
      featuredImageUrl: "javascript:alert(1)",
    });
    expect(parsed.success).toBe(false);
  });
});

describe("document helpers", () => {
  const doc = {
    type: "doc",
    content: [
      { type: "paragraph", content: [{ type: "text", text: "For his anger endureth" }] },
      { type: "paragraph", content: [{ type: "text", text: "but a moment." }] },
    ],
  };

  it("flattens a document for search", () => {
    expect(documentText(doc)).toContain("For his anger endureth");
    expect(documentText(doc)).toContain("but a moment.");
  });

  it("builds a trimmed excerpt", () => {
    const excerpt = excerptFromText("word ".repeat(80), 60);
    expect(excerpt.endsWith("…")).toBe(true);
    expect(excerpt.length).toBeLessThanOrEqual(61);
  });

  it("counts words", () => {
    expect(wordCount(" one  two\nthree ")).toBe(3);
  });
});

describe("content renderer safety", () => {
  it("drops a javascript: link but keeps its text", () => {
    const html = renderToStaticMarkup(
      createElement(ContentRenderer, {
        document: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: "Click me",
                  marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
                },
              ],
            },
          ],
        },
      }),
    );

    expect(html).not.toContain("javascript:");
    expect(html).toContain("Click me");
  });

  it("renders unknown nodes by falling back to their children", () => {
    const html = renderToStaticMarkup(
      createElement(ContentRenderer, {
        document: {
          type: "doc",
          content: [
            {
              type: "mysteryBlock",
              content: [{ type: "text", text: "Still visible" }],
            },
          ],
        },
      }),
    );

    expect(html).toContain("Still visible");
  });

  it("never emits raw HTML from text", () => {
    const html = renderToStaticMarkup(
      createElement(ContentRenderer, {
        document: {
          type: "doc",
          content: [{ type: "paragraph", content: [{ type: "text", text: "<script>x</script>" }] }],
        },
      }),
    );

    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});
