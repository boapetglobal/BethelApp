"use client";

import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Undo2,
} from "lucide-react";
import { useState } from "react";

import type { ContentNode } from "@/lib/content/types";

type Props = {
  initialContent: ContentNode;
  onChange: (document: ContentNode) => void;
};

/**
 * Tiptap editor. Output is ProseMirror JSON, never HTML — the renderer
 * allow-lists node types, so a compromised document cannot inject script.
 */
export function RichTextEditor({ initialContent, onChange }: Props) {
  const [wordCount, setWordCount] = useState(0);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        link: { openOnClick: false, autolink: true },
        heading: { levels: [2, 3] },
      }),
      Image.configure({ inline: false }),
      Placeholder.configure({ placeholder: "Write today's word…" }),
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        class:
          "reading min-h-[320px] rounded-b-[var(--radius-md)] border border-t-0 border-border-strong bg-surface px-4 py-4 focus:outline-none",
        "aria-label": "Devotional body",
      },
    },
    onUpdate: ({ editor: instance }) => {
      onChange(instance.getJSON() as ContentNode);
      setWordCount(instance.getText().trim().split(/\s+/).filter(Boolean).length);
    },
  });

  if (!editor) {
    return (
      <div className="min-h-[360px] rounded-[var(--radius-md)] border border-border-strong bg-surface" />
    );
  }

  const tools = [
    { label: "Bold", icon: Bold, run: () => editor.chain().focus().toggleBold().run(), active: editor.isActive("bold") },
    { label: "Italic", icon: Italic, run: () => editor.chain().focus().toggleItalic().run(), active: editor.isActive("italic") },
    { label: "Heading 2", icon: Heading2, run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), active: editor.isActive("heading", { level: 2 }) },
    { label: "Heading 3", icon: Heading3, run: () => editor.chain().focus().toggleHeading({ level: 3 }).run(), active: editor.isActive("heading", { level: 3 }) },
    { label: "Bullet list", icon: List, run: () => editor.chain().focus().toggleBulletList().run(), active: editor.isActive("bulletList") },
    { label: "Numbered list", icon: ListOrdered, run: () => editor.chain().focus().toggleOrderedList().run(), active: editor.isActive("orderedList") },
    { label: "Quote", icon: Quote, run: () => editor.chain().focus().toggleBlockquote().run(), active: editor.isActive("blockquote") },
  ];

  return (
    <div>
      <div
        role="toolbar"
        aria-label="Formatting"
        className="flex flex-wrap items-center gap-1 rounded-t-[var(--radius-md)] border border-border-strong bg-surface-2 px-1.5 py-1.5"
      >
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.label}
              type="button"
              aria-label={tool.label}
              aria-pressed={tool.active}
              title={tool.label}
              onClick={tool.run}
              className={`inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] ${
                tool.active ? "bg-surface text-royal-ink" : "text-text-2 hover:bg-surface hover:text-text"
              }`}
            >
              <Icon aria-hidden="true" className="size-4" />
            </button>
          );
        })}

        <span className="mx-1 h-6 w-px bg-border-strong" aria-hidden="true" />

        <button
          type="button"
          aria-label="Add link"
          title="Add link"
          onClick={() => {
            const href = window.prompt("Link address (https://…)");
            if (!href) return;
            if (!/^https?:\/\//i.test(href)) {
              window.alert("Only http(s) links are allowed.");
              return;
            }
            editor.chain().focus().setLink({ href }).run();
          }}
          className="inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] text-text-2 hover:bg-surface hover:text-text"
        >
          <Link2 aria-hidden="true" className="size-4" />
        </button>

        <button
          type="button"
          aria-label="Insert image by URL"
          title="Insert image by URL"
          onClick={() => {
            const src = window.prompt("Image URL (https://…)");
            if (!src) return;
            if (!/^https:\/\//i.test(src) && !src.startsWith("/")) {
              window.alert("Only https:// images are allowed.");
              return;
            }
            editor.chain().focus().setImage({ src }).run();
          }}
          className="inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] text-text-2 hover:bg-surface hover:text-text"
        >
          <ImagePlus aria-hidden="true" className="size-4" />
        </button>

        <span className="mx-1 h-6 w-px bg-border-strong" aria-hidden="true" />

        <button
          type="button"
          aria-label="Undo"
          title="Undo"
          onClick={() => editor.chain().focus().undo().run()}
          className="inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] text-text-2 hover:bg-surface hover:text-text"
        >
          <Undo2 aria-hidden="true" className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Redo"
          title="Redo"
          onClick={() => editor.chain().focus().redo().run()}
          className="inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] text-text-2 hover:bg-surface hover:text-text"
        >
          <Redo2 aria-hidden="true" className="size-4" />
        </button>

        <span className="ml-auto pr-2 text-xs tabular-nums text-text-2">{wordCount} words</span>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}
