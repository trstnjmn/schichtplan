'use client';

import React, { useState, useEffect } from 'react';

interface CollapsibleSectionProps {
    title: string;
    children: React.ReactNode;
    initialState?: boolean;
}

const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({ title, children, initialState }) => {
    const [isOpen, setIsOpen] = useState(initialState ?? false);

    useEffect(() => {
        if (initialState !== undefined) {
            setIsOpen(initialState);
        }
    }, [initialState]);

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