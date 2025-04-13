import React, { useState } from 'react';

interface CollapsibleSectionProps {
    title: string;
    children: React.ReactNode;
}

const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="">
            <button className="btn btn-primary mb-4" onClick={() => setIsOpen(!isOpen)}>
                {title} {isOpen ? 'schließen' : 'öffnen'}
            </button>
            {isOpen && children}
        </div>
    );
};

export default CollapsibleSection;