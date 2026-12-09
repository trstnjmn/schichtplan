"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import React, { useEffect } from "react";
import { useI18n } from "@/app/lib/i18n";

interface TiptapProps {
  initialContent: string;
  onContentChange: (content: string) => void;
  placeholder?: string;
}

const MenuButton = ({
  onClick,
  isActive = false,
  label,
  children,
}: {
  onClick: () => void;
  isActive?: boolean;
  label: string;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    aria-pressed={isActive}
    className={`p-2 rounded hover:bg-base-300 ${
      isActive ? "bg-base-300 text-primary" : ""
    }`}
  >
    {children}
  </button>
);

const Tiptap = ({ initialContent, onContentChange }: TiptapProps) => {
  const { t } = useI18n();
  const editor = useEditor({
    extensions: [
      // StarterKit enthält bereits Bold, Italic, Underline, Link und
      // die Listen-Extensions. Separate Registrierung erzeugt duplicates
      // und lässt Listen-/Link-Befehle nicht zuverlässig laufen.
      StarterKit.configure({
        heading: false,
        codeBlock: false,
        paragraph: {}, // Aktiviert Absätze
        hardBreak: {}, // Erlaubt harte Zeilenumbrüche mit Shift+Enter
        link: {
          openOnClick: true,
          HTMLAttributes: {
            class: "text-primary hover:underline",
          },
        },
      }),
    ],
    editable: true,
    content: initialContent,
    autofocus: "end",
    immediatelyRender: false, // Fix SSR hydration issues
    editorProps: {
      attributes: {
        class:
          "prose prose-sm sm:prose lg:prose-lg xl:prose-xl max-w-none min-h-[12rem] px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": t("editor.toolbar"),
      },
    },
    onUpdate: ({ editor }) => {
      onContentChange(editor.getHTML());
    },
  });

  useEffect(() => {
    if (editor && initialContent !== editor.getHTML()) {
      editor.commands.setContent(initialContent);
    }
  }, [editor, initialContent]);

  if (!editor) {
    return null;
  }

  const setLink = () => {
    const url = window.prompt("URL eingeben:");

    if (url === null) {
      return;
    }

    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  return (
    <div className="border rounded-lg bg-base-100">
      <div
        role="toolbar"
        aria-label={t("editor.toolbar")}
        className="flex flex-wrap gap-1 p-2 border-b items-center"
      >
        <MenuButton
          onClick={() => editor.chain().focus().toggleBold().run()}
          isActive={editor.isActive("bold")}
          label={t("editor.bold")}
        >
          <span className="icon-[tabler--bold] size-5" />
        </MenuButton>
        <MenuButton
          onClick={() => editor.chain().focus().toggleItalic().run()}
          isActive={editor.isActive("italic")}
          label={t("editor.italic")}
        >
          <span className="icon-[tabler--italic] size-5" />
        </MenuButton>
        <MenuButton
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          isActive={editor.isActive("underline")}
          label={t("editor.underline")}
        >
          <span className="icon-[tabler--underline] size-5" />
        </MenuButton>
        <div className="w-px h-6 bg-base-300 mx-1" />
        <MenuButton
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          isActive={editor.isActive("bulletList")}
          label={t("editor.bulletList")}
        >
          <span className="icon-[tabler--list] size-5" />
        </MenuButton>
        <MenuButton
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          isActive={editor.isActive("orderedList")}
          label={t("editor.orderedList")}
        >
          <span className="icon-[tabler--list-numbers] size-5" />
        </MenuButton>
        <div className="w-px h-6 bg-base-300 mx-1" />
        <MenuButton
          onClick={setLink}
          isActive={editor.isActive("link")}
          label={t("editor.link")}
        >
          <span className="icon-[tabler--link] size-5" />
        </MenuButton>
        <div className="w-px h-6 bg-base-300 mx-1" />
        <MenuButton
          onClick={() => editor.chain().focus().setHardBreak().run()}
          label={t("editor.hardBreak")}
        >
          <span className="icon-[tabler--arrow-back] size-5 rotate-90" />
        </MenuButton>
        <MenuButton
          onClick={() => editor.commands.insertContent("<br>")}
          label={t("editor.lineBreak")}
        >
          <span className="icon-[tabler--line-height] size-5" />
        </MenuButton>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
};

export default Tiptap;
