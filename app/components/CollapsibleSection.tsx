import React, { useState } from 'react';

interface CollapsibleSectionProps {
    title: string;
    children: React.ReactNode;
}

const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="mb-8">
            <h2 className="text-xl font-semibold mb-2 cursor-pointer" onClick={() => setIsOpen(!isOpen)}>
                {title} {isOpen ? '▼' : '▲'}
            </h2>
            {isOpen && children}
        </div>
    );
};

export default CollapsibleSection;