import type { ReactNode } from "react";

import type { ContentMark, ContentNode } from "@/lib/content/types";

/**
 * Allow-list renderer. Unknown node types render their children (never dropped
 * silently), and unknown marks are ignored. No HTML is ever injected, so a
 * stored document cannot execute script even if the database is tampered with.
 */

function safeHref(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^mailto:/i.test(trimmed)) return trimmed;
  return null;
}

function safeImageSrc(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (/^https:\/\//i.test(trimmed)) return trimmed;
  return null;
}

function applyMarks(text: ReactNode, marks: ContentMark[] | undefined, key: string): ReactNode {
  if (!marks?.length) return text;

  return marks.reduce<ReactNode>((accumulator, mark, index) => {
    const markKey = `${key}-m${index}`;
    switch (mark.type) {
      case "bold":
        return <strong key={markKey}>{accumulator}</strong>;
      case "italic":
        return <em key={markKey}>{accumulator}</em>;
      case "strike":
        return <s key={markKey}>{accumulator}</s>;
      case "code":
        return (
          <code key={markKey} className="rounded bg-surface-2 px-1 py-0.5 text-[0.95em]">
            {accumulator}
          </code>
        );
      case "link": {
        const href = safeHref(mark.attrs?.href);
        if (!href) return accumulator;
        return (
          <a
            key={markKey}
            href={href}
            rel="noopener noreferrer nofollow"
            target={href.startsWith("http") ? "_blank" : undefined}
            className="text-royal underline underline-offset-2"
          >
            {accumulator}
          </a>
        );
      }
      default:
        return accumulator;
    }
  }, text);
}

function renderNodes(nodes: ContentNode[] | undefined, keyPrefix: string): ReactNode {
  if (!nodes?.length) return null;
  return nodes.map((node, index) => renderNode(node, `${keyPrefix}-${index}`));
}

function renderNode(node: ContentNode, key: string): ReactNode {
  const children = renderNodes(node.content, key);

  switch (node.type) {
    case "doc":
      return <div key={key}>{children}</div>;

    case "paragraph":
      return <p key={key}>{children ?? <br />}</p>;

    case "heading": {
      const level = Number(node.attrs?.level ?? 2);
      if (level === 3) return <h3 key={key}>{children}</h3>;
      return <h2 key={key}>{children}</h2>;
    }

    case "bulletList":
      return <ul key={key}>{children}</ul>;

    case "orderedList":
      return <ol key={key}>{children}</ol>;

    case "listItem":
      return <li key={key}>{children}</li>;

    case "blockquote":
      return <blockquote key={key}>{children}</blockquote>;

    case "horizontalRule":
      return <hr key={key} />;

    case "hardBreak":
      return <br key={key} />;

    case "image": {
      const src = safeImageSrc(node.attrs?.src);
      if (!src) return null;
      const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "";
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={key}
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="my-5 w-full rounded-[var(--radius-md)]"
        />
      );
    }

    case "text":
      if (typeof node.text !== "string") return null;
      return <span key={key}>{applyMarks(node.text, node.marks, key)}</span>;

    default:
      return <div key={key}>{children}</div>;
  }
}

export function ContentRenderer({ document }: { document: ContentNode }) {
  return <div className="reading">{renderNode(document, "root")}</div>;
}
