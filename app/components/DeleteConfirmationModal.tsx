// components/DeleteConfirmationModal.tsx
import React from 'react';

interface DeleteConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    message: string;
    itemName: string;
}

const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({ isOpen, onClose, onConfirm, message, itemName }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-50 flex items-center justify-center">
                <div className="modal-content">
                    <div className="modal-header">
                        <h3 className="modal-title">Bist du sicher?</h3>
                    </div>
                    <div className="modal-body">
                        <p className="mb-4">{message.replace('{itemName}', itemName)}</p>
                    </div>

                    <div className="modal-footer">
                        <button
                            className="btn btn-secondary"
                            onClick={onClose}
                        >
                            Abbrechen
                        </button>
                        <button
                            className="btn btn-error"
                            onClick={onConfirm}
                        >
                            Löschen
                        </button>
                    </div>
                </div>
            </div>
    );
};

export default DeleteConfirmationModal;
