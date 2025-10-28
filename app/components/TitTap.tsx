'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useEffect } from 'react'
import Bold from '@tiptap/extension-bold'
import Italic from '@tiptap/extension-italic'
import Underline from '@tiptap/extension-underline'
import BulletList from '@tiptap/extension-bullet-list'
import OrderedList from '@tiptap/extension-ordered-list'
import ListItem from '@tiptap/extension-list-item'
import Link from '@tiptap/extension-link'

interface TiptapProps {
    initialContent: string;
    onContentChange: (content: string) => void;
    placeholder?: string;
}

const MenuButton = ({ 
    onClick, 
    isActive = false, 
    children 
}: { 
    onClick: () => void; 
    isActive?: boolean; 
    children: React.ReactNode 
}) => (
    <button
        type="button"
        onClick={onClick}
        className={`p-2 rounded hover:bg-base-300 ${
            isActive ? 'bg-base-300 text-primary' : ''
        }`}
    >
        {children}
    </button>
);

const Tiptap = ({ initialContent, onContentChange, placeholder = 'Beginne mit der Eingabe...' }: TiptapProps) => {
    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                heading: false,
                codeBlock: false,
                paragraph: {}, // Aktiviert Absätze
                hardBreak: {}, // Erlaubt harte Zeilenumbrüche mit Shift+Enter
            }),
            Bold,
            Italic,
            Underline,
            BulletList,
            OrderedList,
            ListItem,
            Link.configure({
                openOnClick: true,
                HTMLAttributes: {
                    class: 'text-primary hover:underline',
                },
            }),
        ],
        editable: true,
        content: initialContent,
        autofocus: 'end',
        immediatelyRender: false, // Fix SSR hydration issues
        editorProps: {
            attributes: {
                class: 'prose prose-sm sm:prose lg:prose-lg xl:prose-xl max-w-none focus:outline-none min-h-[12rem] px-4',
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
        const url = window.prompt('URL eingeben:');

        if (url === null) {
            return;
        }

        if (url === '') {
            editor.chain().focus().extendMarkRange('link').unsetLink().run();
            return;
        }

        editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
    };

    return (
        <div className="border rounded-lg bg-base-100">
            <div className="flex flex-wrap gap-1 p-2 border-b items-center">
                <MenuButton
                    onClick={() => editor.chain().focus().toggleBold().run()}
                    isActive={editor.isActive('bold')}
                >
                    <span className="icon-[tabler--bold] size-5" />
                </MenuButton>
                <MenuButton
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                    isActive={editor.isActive('italic')}
                >
                    <span className="icon-[tabler--italic] size-5" />
                </MenuButton>
                <div className="w-px h-6 bg-base-300 mx-1" />
                <MenuButton
                    onClick={() => editor.chain().focus().toggleBulletList().run()}
                    isActive={editor.isActive('bulletList')}
                >
                    <span className="icon-[tabler--list] size-5" />
                </MenuButton>
                <MenuButton
                    onClick={() => editor.chain().focus().toggleOrderedList().run()}
                    isActive={editor.isActive('orderedList')}
                >
                    <span className="icon-[tabler--list-numbers] size-5" />
                </MenuButton>
                <div className="w-px h-6 bg-base-300 mx-1" />
                <MenuButton
                    onClick={setLink}
                    isActive={editor.isActive('link')}
                >
                    <span className="icon-[tabler--link] size-5" />
                </MenuButton>
                <div className="w-px h-6 bg-base-300 mx-1" />
                <MenuButton
                    onClick={() => editor.chain().focus().setHardBreak().run()}
                >
                    <span className="icon-[tabler--arrow-back] size-5 rotate-90" />
                </MenuButton>
                <MenuButton
                    onClick={() => editor.commands.insertContent('<br>')}
                >
                    <span className="icon-[tabler--line-height] size-5" />
                </MenuButton>
                <MenuButton
                    onClick={() => editor.chain().focus().toggleUnderline().run()}
                    isActive={editor.isActive('underline')}
                >
                    <span className="icon-[tabler--underline] size-5" />
                </MenuButton>
            </div>
            <EditorContent editor={editor} />
        </div>
    );
};

export default Tiptap;