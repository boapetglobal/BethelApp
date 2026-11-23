/**
 * Tiptap / ProseMirror JSON.
 *
 * Content is stored as JSON and rendered by an allow-list renderer — never as
 * raw HTML. That removes the XSS surface that storing HTML would create and
 * keeps the content portable if the editor changes later.
 */

export type ContentMark = {
  type: string;
  attrs?: Record<string, unknown>;
};

export type ContentNode = {
  type?: string;
  attrs?: Record<string, unknown>;
  content?: ContentNode[];
  text?: string;
  marks?: ContentMark[];
};

export const EMPTY_DOCUMENT: ContentNode = { type: "doc", content: [] };

const BLOCK_TYPES = new Set([
  "paragraph",
  "heading",
  "blockquote",
  "listItem",
  "bulletList",
  "orderedList",
]);

/** Flattens a document to plain text for search and excerpts. */
export function documentText(node: ContentNode | null | undefined): string {
  if (!node) return "";

  const parts: string[] = [];

  const walk = (current: ContentNode) => {
    if (typeof current.text === "string" && current.text.length > 0) {
      parts.push(current.text);
    }
    if (current.content) {
      for (const child of current.content) walk(child);
    }
    if (current.type && BLOCK_TYPES.has(current.type)) parts.push("\n");
  };

  walk(node);

  return parts
    .join(" ")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
}

/** A short, single-paragraph preview. */
export function excerptFromText(text: string, maxLength = 180): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= maxLength) return flat;
  const cut = flat.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 40 ? lastSpace : maxLength).trimEnd()}…`;
}

/** Counts words for reading-time estimates. */
export function wordCount(text: string): number {
  const matches = text.trim().match(/\S+/g);
  return matches ? matches.length : 0;
}
