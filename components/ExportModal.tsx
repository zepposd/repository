import React, { useState } from 'react';
import { DocumentRecord } from '../types';

export type ExportOptions = {
    identity: boolean;
    categories: boolean;
    originalText: boolean;
    translatedText: boolean;
};

interface ExportModalProps {
    isOpen: boolean;
    onClose: () => void;
    document: DocumentRecord;
    translatedText: string | null;
    onExport: (options: ExportOptions, format: 'txt' | 'json') => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ isOpen, onClose, document, translatedText, onExport }) => {
    const [options, setOptions] = useState<ExportOptions>({
        identity: true,
        categories: true,
        originalText: true,
        translatedText: true,
    });

    const handleOptionChange = (option: keyof ExportOptions) => {
        setOptions(prev => ({ ...prev, [option]: !prev[option] }));
    };
    
    if (!isOpen) return null;

    const renderCheckbox = (key: keyof ExportOptions, label: string, disabled: boolean = false) => (
        <div className="flex items-center">
            <input
                type="checkbox"
                id={`export-${key}`}
                checked={!disabled && options[key]}
                onChange={() => handleOptionChange(key)}
                disabled={disabled}
                className="h-4 w-4 rounded border-gray-600 bg-gray-900 text-indigo-600 focus:ring-indigo-600 disabled:opacity-50"
            />
            <label htmlFor={`export-${key}`} className={`ml-3 text-gray-300 ${disabled ? 'text-gray-500' : 'cursor-pointer'}`}>
                {label}
            </label>
        </div>
    );
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50" onClick={onClose}>
            <div className="bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg p-6 m-4" onClick={e => e.stopPropagation()}>
                <h2 className="text-2xl font-bold text-indigo-400 mb-4">Εξαγωγή Εγγράφου</h2>
                <p className="text-gray-400 mb-6">Επιλέξτε τα τμήματα που θέλετε να εξαγάγετε και την επιθυμητή μορφή.</p>

                <div className="space-y-4">
                    {renderCheckbox('identity', 'Ταυτότητα Εγγράφου')}
                    {renderCheckbox('categories', 'Κατηγορίες')}
                    {renderCheckbox('originalText', 'Πρωτότυπο Κείμενο')}
                    {renderCheckbox('translatedText', 'Μεταφρασμένο Κείμενο', !translatedText)}
                </div>

                <div className="mt-8 flex flex-wrap justify-end gap-3">
                    <button onClick={onClose} className="py-2 px-4 rounded-lg text-gray-300 hover:bg-gray-700 transition-colors">
                        Ακύρωση
                    </button>
                    <button 
                        onClick={() => onExport(options, 'txt')}
                        className="bg-gray-600 hover:bg-gray-500 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                    >
                        TXT
                    </button>
                     <button 
                        onClick={() => onExport(options, 'json')}
                        className="bg-gray-600 hover:bg-gray-500 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                    >
                        JSON
                    </button>
                </div>
            </div>
        </div>
    );
};