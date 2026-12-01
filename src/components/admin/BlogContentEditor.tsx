"use client";

import { useEffect, type MouseEvent, type ReactNode } from "react";
import {
  EditorContent,
  useEditor,
  useEditorState,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { toEditorHtml } from "@/lib/blog-content-format.cjs";

type Props = {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
};

const extensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    listKeymap: {},
    link: { openOnClick: false, autolink: false },
  }),
  TextAlign.configure({ types: ["heading", "paragraph"] }),
];

const baseButtonClass =
  "inline-flex min-h-8 items-center justify-center rounded-md border px-2.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cyan-700 disabled:cursor-not-allowed disabled:opacity-50";

function preventToolbarFocus(event: MouseEvent<HTMLButtonElement>) {
  event.preventDefault();
}

function ToolbarButton({
  children,
  label,
  active = false,
  disabled,
  onClick,
}: {
  children: ReactNode;
  label: string;
  active?: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      disabled={disabled}
      onMouseDown={preventToolbarFocus}
      onClick={onClick}
      className={`${baseButtonClass} ${active ? "border-[#0a3a82] bg-[#0a3a82] text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"}`}
    >
      {children}
    </button>
  );
}

export default function BlogContentEditor({
  value,
  disabled = false,
  onChange,
}: Props) {
  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions,
    content: toEditorHtml(value),
    editorProps: {
      attributes: {
        class:
          "prose prose-sm max-w-none min-h-[280px] px-4 py-3 text-slate-800 outline-none focus:outline-none",
        "aria-label": "Blog yazısı içeriği",
      },
    },
    onUpdate: ({ editor: current }) => onChange(current.getHTML()),
  });

  const activeFormats = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      if (!current) return null;
      const paragraphAlign = current.getAttributes("paragraph").textAlign;
      const headingAlign = current.getAttributes("heading").textAlign;
      return {
        paragraph: current.isActive("paragraph"),
        heading1: current.isActive("heading", { level: 1 }),
        heading2: current.isActive("heading", { level: 2 }),
        heading3: current.isActive("heading", { level: 3 }),
        bold: current.isActive("bold"),
        italic: current.isActive("italic"),
        underline: current.isActive("underline"),
        strike: current.isActive("strike"),
        bulletList: current.isActive("bulletList"),
        orderedList: current.isActive("orderedList"),
        blockquote: current.isActive("blockquote"),
        link: current.isActive("link"),
        alignment: paragraphAlign || headingAlign || "left",
      };
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [disabled, editor]);

  useEffect(() => {
    if (!editor) return;
    const normalized = toEditorHtml(value);
    if (editor.getHTML() !== normalized) {
      editor.commands.setContent(normalized, { emitUpdate: false });
    }
  }, [editor, value]);

  function setLink() {
    if (!editor) return;
    const previous = editor.getAttributes("link").href as string | undefined;
    const href = window.prompt("Bağlantı adresi", previous ?? "https://");
    if (href === null) return;
    if (!href.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: href.trim() }).run();
  }

  if (!editor) {
    return (
      <div
        className="min-h-[340px] rounded-xl border border-slate-200 bg-white"
        aria-label="Editör yükleniyor"
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-cyan-600 focus-within:ring-4 focus-within:ring-cyan-600/10">
      <div
        className="flex flex-wrap gap-1.5 border-b border-slate-200 bg-slate-50 p-2"
        role="toolbar"
        aria-label="Blog metin biçimlendirme"
      >
        <ToolbarButton label="Normal paragraf" active={!!activeFormats?.paragraph} disabled={disabled} onClick={() => editor.chain().focus().setParagraph().run()}>P</ToolbarButton>
        <ToolbarButton label="Başlık 1" active={!!activeFormats?.heading1} disabled={disabled} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>H1</ToolbarButton>
        <ToolbarButton label="Başlık 2" active={!!activeFormats?.heading2} disabled={disabled} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>H2</ToolbarButton>
        <ToolbarButton label="Başlık 3" active={!!activeFormats?.heading3} disabled={disabled} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>H3</ToolbarButton>
        <ToolbarButton label="Kalın" active={!!activeFormats?.bold} disabled={disabled} onClick={() => editor.chain().focus().toggleBold().run()}><strong>K</strong></ToolbarButton>
        <ToolbarButton label="İtalik" active={!!activeFormats?.italic} disabled={disabled} onClick={() => editor.chain().focus().toggleItalic().run()}><em>İ</em></ToolbarButton>
        <ToolbarButton label="Altı çizili" active={!!activeFormats?.underline} disabled={disabled} onClick={() => editor.chain().focus().toggleUnderline().run()}><u>A</u></ToolbarButton>
        <ToolbarButton label="Üstü çizili" active={!!activeFormats?.strike} disabled={disabled} onClick={() => editor.chain().focus().toggleStrike().run()}><s>Ü</s></ToolbarButton>
        <ToolbarButton label="Madde işaretli liste" active={!!activeFormats?.bulletList} disabled={disabled} onClick={() => editor.chain().focus().toggleBulletList().run()}>• Liste</ToolbarButton>
        <ToolbarButton label="Numaralı liste" active={!!activeFormats?.orderedList} disabled={disabled} onClick={() => editor.chain().focus().toggleOrderedList().run()}>1. Liste</ToolbarButton>
        <ToolbarButton label="Liste içinde girintiyi artır" disabled={disabled} onClick={() => editor.chain().focus().sinkListItem("listItem").run()}>İçeri al</ToolbarButton>
        <ToolbarButton label="Liste içinde girintiyi azalt" disabled={disabled} onClick={() => editor.chain().focus().liftListItem("listItem").run()}>Dışarı al</ToolbarButton>
        <ToolbarButton label={activeFormats?.link ? "Bağlantıyı düzenle" : "Bağlantı ekle"} active={!!activeFormats?.link} disabled={disabled} onClick={setLink}>Bağlantı</ToolbarButton>
        <ToolbarButton label="Bağlantıyı kaldır" disabled={disabled} onClick={() => editor.chain().focus().extendMarkRange("link").unsetLink().run()}>Bağlantıyı kaldır</ToolbarButton>
        <ToolbarButton label="Alıntı" active={!!activeFormats?.blockquote} disabled={disabled} onClick={() => editor.chain().focus().toggleBlockquote().run()}>Alıntı</ToolbarButton>
        <span className="mx-1 hidden border-l border-slate-300 sm:block" aria-hidden="true" />
        {(["left", "center", "right", "justify"] as const).map((alignment) => (
          <ToolbarButton
            key={alignment}
            label={`Metni ${alignment === "left" ? "sola" : alignment === "center" ? "ortala" : alignment === "right" ? "sağa" : "iki yana"} hizala`}
            active={activeFormats?.alignment === alignment}
            disabled={disabled}
            onClick={() => editor.chain().focus().setTextAlign(alignment).run()}
          >
            {alignment === "left" ? "Sol" : alignment === "center" ? "Orta" : alignment === "right" ? "Sağ" : "İki yana"}
          </ToolbarButton>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
