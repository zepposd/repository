import React, { useState, useEffect } from 'react';
// FIX: Added Classification to import from types.
import { DocumentRecord, DocumentIdentity, Classification, CategoryHierarchy, CategoryNode } from '../types';
// FIX: Add BackIcon, SaveIcon, PencilIcon to import from Icons.
import { BackIcon, SaveIcon, DeleteIcon, PencilIcon, FileIcon, ExportIcon } from './Icons';
// FIX: Add import for translateText from geminiService.
import { translateText } from '../services/geminiService';
// FIX: Add import for ExportModal and ExportOptions.
import { ExportModal, ExportOptions } from './ExportModal';

interface DocumentDetailViewProps {
  document: DocumentRecord;
  onBack: () => void;
  onUpdate: (document: DocumentRecord, id: string) => void;
  onDelete: (id: string) => void;
  categoryHierarchy: CategoryHierarchy;
}
// FIX: Co-locating CategorySelector component and its helpers to avoid creating a new file.
interface CategorySelectorProps {
    hierarchy: CategoryHierarchy;
    selected: string[][]; // Array of paths
    onToggle: (path: string[]) => void;
    disabled: boolean;
}

const RecursiveNode: React.FC<{
    node: CategoryNode;
    path: string[];
    selected: string[][];
    onToggle: (path: string[]) => void;
    disabled: boolean;
}> = ({ node, path, selected, onToggle, disabled }) => {
    
    const isSelected = (currentPath: string[]) => {
        // Check if the current path is exactly in the selected list
        return selected.some(s => JSON.stringify(s) === JSON.stringify(currentPath));
    };

    const isIndeterminate = (currentPath: string[]) => {
        // Check if this node is not selected, but some of its children are
        if (isSelected(currentPath)) return false;
        
        return selected.some(s => s.length > currentPath.length && s.slice(0, currentPath.length).every((seg, i) => seg === currentPath[i]));
    }

    return (
        <div className="pl-4">
            {Object.keys(node).sort().map(key => {
                const currentPath = [...path, key];
                const isChecked = isSelected(currentPath);
                const isIndet = isIndeterminate(currentPath);
                
                const labelColor = isChecked
                    ? (disabled ? 'text-indigo-500 opacity-80' : 'text-indigo-400 font-bold')
                    : (disabled ? 'text-gray-500' : 'text-gray-300');

                return (
                    <div key={key}>
                        <div className="flex items-center my-1">
                            <input
                                type="checkbox"
                                id={currentPath.join('-')}
                                checked={isChecked}
                                // FIX: Correctly set indeterminate state on checkbox ref.
                                ref={el => { if (el) { el.indeterminate = isIndet; }}}
                                onChange={() => onToggle(currentPath)}
                                disabled={disabled}
                                className="h-4 w-4 rounded border-gray-600 bg-gray-900 text-indigo-600 focus:ring-indigo-600 disabled:opacity-50"
                            />
                            <label htmlFor={currentPath.join('-')} className={`ml-2 ${disabled ? '' : 'cursor-pointer'} ${labelColor}`}>{key}</label>
                        </div>
                        {node[key] && <RecursiveNode node={node[key]!} path={currentPath} selected={selected} onToggle={onToggle} disabled={disabled} />}
                    </div>
                );
            })}
        </div>
    );
};


const CategorySelector: React.FC<CategorySelectorProps> = ({ hierarchy, selected, onToggle, disabled }) => {
    return (
        <div className="max-h-96 overflow-y-auto pr-2">
            {Object.keys(hierarchy).sort().map(key => {
                const path = [key];
                const isChecked = selected.some(s => JSON.stringify(s) === JSON.stringify(path));

                const isIndeterminate = (currentPath: string[]) => {
                    if (isChecked) return false;
                    return selected.some(s => s.length > currentPath.length && s.slice(0, currentPath.length).every((seg, i) => seg === currentPath[i]));
                }
                const isIndet = isIndeterminate(path);

                const labelColor = isChecked
                    ? (disabled ? 'text-indigo-500 opacity-80' : 'text-indigo-400 font-bold')
                    : (disabled ? 'text-gray-400' : 'text-gray-200');

                return (
                    <div key={key}>
                         <div className="flex items-center my-1">
                            <input
                                type="checkbox"
                                id={path.join('-')}
                                checked={isChecked}
                                // FIX: Correctly set indeterminate state on checkbox ref.
                                ref={el => { if (el) { el.indeterminate = isIndet; }}}
                                onChange={() => onToggle(path)}
                                disabled={disabled}
                                className="h-4 w-4 rounded border-gray-600 bg-gray-900 text-indigo-600 focus:ring-indigo-600 disabled:opacity-50"
                            />
                            <label htmlFor={path.join('-')} className={`ml-2 font-semibold ${disabled ? '' : 'cursor-pointer'} ${labelColor}`}>{key}</label>
                        </div>
                        {hierarchy[key] && <RecursiveNode node={hierarchy[key]!} path={path} selected={selected} onToggle={onToggle} disabled={disabled} />}
                    </div>
                );
            })}
        </div>
    );
};

const IdentityField: React.FC<{
    fieldKey: keyof DocumentIdentity;
    label: string;
    value: string;
    isEditing: boolean;
    forceReadOnly?: boolean;
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
}> = ({ fieldKey, label, value, isEditing, forceReadOnly = false, onChange }) => {
    const textareaRef = React.useRef<HTMLTextAreaElement>(null);

    React.useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto'; // Reset height
            textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
        }
    }, [value, isEditing]); // Rerun on value change or when toggling edit mode

    const isFullWidth = ['title', 'archiveInfo'].includes(fieldKey);

    return (
        <div className={isFullWidth ? 'sm:col-span-2' : ''}>
            <label htmlFor={fieldKey} className="block text-sm font-medium text-gray-400">{label}</label>
            <textarea
                id={fieldKey}
                name={fieldKey}
                value={value}
                onChange={onChange}
                readOnly={!isEditing || forceReadOnly}
                rows={1}
                ref={textareaRef}
                className={`mt-1 block w-full rounded-md shadow-sm sm:text-sm resize-none overflow-hidden ${isEditing && !forceReadOnly ? 'bg-gray-700 border-gray-600 focus:border-indigo-500 focus:ring-indigo-500' : 'bg-gray-800 border-gray-700 cursor-default'}`}
            />
        </div>
    );
};

export const DocumentDetailView: React.FC<DocumentDetailViewProps> = ({ document, onBack, onUpdate, onDelete, categoryHierarchy }) => {
  const [editedDocument, setEditedDocument] = useState<DocumentRecord>(document);
  const [isEditing, setIsEditing] = useState(false);
  const [translatedText, setTranslatedText] = useState<string | null>(document.translatedText || null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [activeTextTab, setActiveTextTab] = useState<'original' | 'translation'>('original');
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  useEffect(() => {
    setEditedDocument(document);
    setIsEditing(false); // Reset editing state on document change
    // Reset translation state
    setTranslatedText(document.translatedText || null);
    setIsTranslating(false);
    setTranslationError(null);
    setActiveTextTab('original');
  }, [document]);

  const handleIdentityChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEditedDocument(prev => ({
      ...prev,
      documentIdentity: {
        ...(prev.documentIdentity as DocumentIdentity),
        [name]: value,
      },
    }));
  };
  
  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setEditedDocument(prev => ({ ...prev, extractedText: e.target.value }));
  }

  const handleClassificationToggle = (path: string[]) => {
    setEditedDocument(prev => {
        const isAlreadySelected = prev.classifications.some(c => JSON.stringify(c.path) === JSON.stringify(path));
        let newClassifications: Classification[];
        if (isAlreadySelected) {
            newClassifications = prev.classifications.filter(c => JSON.stringify(c.path) !== JSON.stringify(path));
        } else {
            newClassifications = [...prev.classifications, { path }];
        }
        return { ...prev, classifications: newClassifications };
    });
  };

  const handleSave = () => {
    onUpdate(editedDocument, document.id);
    setIsEditing(false);
  };
  
  const handleDelete = () => {
      if (window.confirm('Είστε σίγουροι ότι θέλετε να διαγράψετε αυτό το έγγραφο;')) {
        onDelete(document.id);
      }
  }
  
  const handleTranslate = async () => {
    // If we already have a translation, just switch tabs
    if (translatedText && !translationError) {
        setActiveTextTab('translation');
        return;
    }
    // If translation is in progress, do nothing
    if (isTranslating) return;

    setIsTranslating(true);
    setTranslationError(null);
    setActiveTextTab('translation'); // Switch tab immediately to show loading state

    try {
        // FIX: call translateText with correct arguments
        const translation = await translateText(editedDocument.extractedText, "Ελληνικά");
        setTranslatedText(translation);
    } catch (err) {
        setTranslationError(err instanceof Error ? err.message : 'Η μετάφραση απέτυχε.');
    } finally {
        setIsTranslating(false);
    }
  };

  const handleExport = async (options: ExportOptions, format: 'txt' | 'json') => {
    let content = '';
    let mimeType = '';
    const fileBaseName = document.documentIdentity?.title?.replace(/[\\/:*?"<>|]/g, '_').replace(/ /g, '_') || 'document';
    const filename = `${fileBaseName}.${format}`;

    const labels: { [key in keyof DocumentIdentity]: string } = {
        originalFileName: 'Όνομα Αρχείου',
        title: 'Τίτλος', 
        date: 'Ημερομηνία', 
        protocolNumber: 'Αρ. Πρωτοκόλλου', 
        author: 'Εκδότης/Συντάκτης',
        recipient: 'Παραλήπτης', 
        place: 'Τόπος', 
        archiveInfo: 'Πληροφορίες Αρχειοθέτησης'
    };
    
    // --- TXT Generation ---
    if (format === 'txt') {
        mimeType = 'text/plain;charset=utf-8';
        const output: string[] = [];
        
        if (options.identity && document.documentIdentity) {
            output.push('--- ΤΑΥΤΟΤΗΤΑ ΕΓΓΡΑΦΟΥ ---');
            Object.entries(document.documentIdentity).forEach(([key, value]) => {
                output.push(`${labels[key as keyof DocumentIdentity] || key}: ${value || '-'}`);
            });
            output.push('');
        }
        
        if (options.categories && document.classifications.length > 0) {
            output.push('--- ΚΑΤΗΓΟΡΙΕΣ ---');
            document.classifications.forEach(c => output.push(`- ${c.path.join(' > ')}`));
            output.push('');
        }

        if (options.originalText) {
            output.push('--- ΠΡΩΤΟΤΥΠΟ ΚΕΙΜΕΝΟ ---');
            output.push(document.extractedText);
            output.push('');
        }

        if (options.translatedText && translatedText) {
            output.push('--- ΜΕΤΑΦΡΑΣΜΕΝΟ ΚΕΙΜΕΝΟ (ΕΛ) ---');
            output.push(translatedText);
            output.push('');
        }
        
        content = output.join('\r\n');

    // --- JSON Generation ---
    } else if (format === 'json') {
        mimeType = 'application/json;charset=utf-8';
        const exportObj: any = {};
        if (options.identity) exportObj.documentIdentity = document.documentIdentity;
        if (options.categories) exportObj.classifications = document.classifications;
        if (options.originalText) exportObj.extractedText = document.extractedText;
        if (options.translatedText && translatedText) exportObj.translatedText = translatedText;
        content = JSON.stringify(exportObj, null, 2);
    }

    if (!content.trim()) {
        alert("Δεν επιλέχθηκε περιεχόμενο για εξαγωγή.");
        return;
    }
    
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement('a');
a.href = url;
a.download = filename;
window.document.body.appendChild(a);
a.click();
window.document.body.removeChild(a);
URL.revokeObjectURL(url);
    
    setIsExportModalOpen(false);
};

  const renderIdentityField = (key: keyof DocumentIdentity, label: string, forceReadOnly: boolean = false) => (
      <IdentityField
          fieldKey={key}
          label={label}
          value={editedDocument.documentIdentity?.[key] || ''}
          isEditing={isEditing}
          forceReadOnly={forceReadOnly}
          onChange={handleIdentityChange}
      />
  );

  return (
    <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
            <button onClick={onBack} className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
                <BackIcon className="w-6 h-6"/>
                <span>Πίσω στον Κατάλογο</span>
            </button>
            <div className="flex items-center gap-4">
                <button onClick={() => setIsExportModalOpen(true)} className="flex items-center gap-2 bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-lg transition-all duration-300">
                    <ExportIcon className="w-5 h-5"/>
                    <span>Εξαγωγή</span>
                </button>
                {isEditing ? (
                    <button onClick={handleSave} className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold py-2 px-4 rounded-lg transition-all duration-300">
                        <SaveIcon className="w-5 h-5"/>
                        <span>Αποθήκευση</span>
                    </button>
                ) : (
                    <button onClick={() => setIsEditing(true)} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg transition-all duration-300">
                        <PencilIcon className="w-5 h-5"/>
                        <span>Επεξεργασία</span>
                    </button>
                )}
                 <button onClick={handleDelete} className="flex items-center gap-2 bg-red-800 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                    <DeleteIcon className="w-5 h-5"/>
                    <span>Διαγραφή</span>
                </button>
            </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column: Image or File */}
            <div className="bg-gray-800 rounded-2xl p-4 shadow-lg flex flex-col items-center justify-center min-h-[400px]">
                {editedDocument.mimeType.startsWith('image/') ? (
                    <img src={editedDocument.image} alt="Document" className="max-w-full max-h-[80vh] rounded-lg object-contain" />
                ) : (
                    <div className="text-center text-gray-400 p-4">
                        <FileIcon className="w-32 h-32 mx-auto text-gray-500"/>
                        <p className="mt-4 text-lg font-semibold">{editedDocument.documentIdentity?.title || 'Έγγραφο'}</p>
                        <p className="text-sm">{editedDocument.mimeType}</p>
                        <a 
                            href={editedDocument.image} 
                            download={editedDocument.documentIdentity?.originalFileName || 'document'}
                            className="mt-6 inline-block bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
                        >
                            Λήψη Αρχείου
                        </a>
                    </div>
                )}
            </div>

            {/* Right Column: Details */}
            <div className="space-y-6">
                <div className="bg-gray-800 rounded-2xl p-6 shadow-lg">
                    <h3 className="text-xl font-bold text-indigo-400 mb-4">Ταυτότητα Εγγράφου</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {renderIdentityField('originalFileName', 'Όνομα Αρχείου', true)}
                        {renderIdentityField('title', 'Τίτλος')}
                        {renderIdentityField('date', 'Ημερομηνία')}
                        {renderIdentityField('protocolNumber', 'Αρ. Πρωτοκόλλου')}
                        {renderIdentityField('author', 'Εκδότης/Συντάκτης')}
                        {renderIdentityField('recipient', 'Παραλήπτης')}
                        {renderIdentityField('place', 'Τόπος')}
                        {renderIdentityField('archiveInfo', 'Πληροφορίες Αρχειοθέτησης')}
                    </div>
                </div>
                
                <div className="bg-gray-800 rounded-2xl p-6 shadow-lg">
                    <h3 className="text-xl font-bold text-indigo-400 mb-4">Κατηγορίες</h3>
                    <CategorySelector 
                        hierarchy={categoryHierarchy} 
                        selected={editedDocument.classifications.map(c => c.path)}
                        onToggle={handleClassificationToggle}
                        disabled={!isEditing}
                    />
                </div>

                <div className="bg-gray-800 rounded-2xl p-6 shadow-lg">
                    <div className="flex border-b border-gray-700 mb-4">
                        <button 
                            onClick={() => setActiveTextTab('original')}
                            className={`px-4 py-2 font-medium text-sm transition-colors rounded-t-md ${activeTextTab === 'original' ? 'bg-gray-700/50 text-indigo-400' : 'text-gray-400 hover:bg-gray-700/25'}`}
                        >
                            Πρωτότυπο Κείμενο
                        </button>
                        <button 
                            onClick={handleTranslate}
                            disabled={isTranslating}
                            className={`px-4 py-2 font-medium text-sm transition-colors rounded-t-md flex items-center gap-2 ${activeTextTab === 'translation' ? 'bg-gray-700/50 text-indigo-400' : 'text-gray-400 hover:bg-gray-700/25'}`}
                        >
                            {isTranslating && !translatedText && (
                                // FIX: Cannot find name 'div'. Corrected a typo in the viewBox attribute of the SVG element.
                                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            )}
                            Μετάφραση (ΕΛ)
                        </button>
                    </div>

                    {activeTextTab === 'original' ? (
                        <textarea
                            value={editedDocument.extractedText}
                            onChange={handleTextChange}
                            readOnly={!isEditing}
                            rows={10}
                            className={`w-full p-2 font-mono text-sm leading-6 rounded-md ${isEditing ? 'bg-gray-700 border-gray-600 focus:border-indigo-500 focus:ring-indigo-500' : 'bg-gray-900/50 border-gray-700 cursor-default'}`}
                        />
                    ) : (
                        <div className="min-h-[240px] p-2 bg-gray-900/50 rounded-md border border-gray-700">
                             {isTranslating && !translatedText ? (
                                <div className="flex justify-center items-center h-full text-gray-400">
                                    <span>Γίνεται μετάφραση...</span>
                                </div>
                            ) : translationError ? (
                                <div className="p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-lg text-center">
                                    <p className="font-semibold">Σφάλμα Μετάφρασης!</p>
                                    <p>{translationError}</p>
                                </div>
                            ) : (
                                <textarea
                                    value={translatedText || ''}
                                    readOnly
                                    rows={10}
                                    className="w-full h-full font-mono text-sm leading-6 bg-transparent border-none focus:ring-0 resize-none"
                                />
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
        <ExportModal
            isOpen={isExportModalOpen}
            onClose={() => setIsExportModalOpen(false)}
            document={document}
            translatedText={translatedText}
            onExport={handleExport}
        />
    </div>
  );
};