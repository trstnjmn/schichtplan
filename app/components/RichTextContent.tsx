'use client'

interface RichTextContentProps {
    content: string;
    className?: string;
}

export default function RichTextContent({ content, className = '' }: RichTextContentProps) {
    if (!content) return null;
    
    return (
        <div 
            className={`prose max-w-none ${className}`}
            dangerouslySetInnerHTML={{ __html: content }}
        />
    );
}