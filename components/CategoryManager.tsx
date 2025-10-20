import React, { useState, useEffect, useRef } from 'react';
// FIX: Import 'DocumentRecord' to resolve 'Cannot find name' error.
import { CategoryHierarchy, CategoryNode, EditAction, DocumentRecord } from '../types';
import { AddIcon, DeleteIcon, PencilIcon, SaveIcon, UploadIcon, ExportIcon } from './Icons';

interface CategoryManagerProps {
    hierarchy: CategoryHierarchy;
    onHierarchyChange: (newHierarchy: CategoryHierarchy, actions: EditAction[]) => void;
    autoTranslate: boolean;
    onAutoTranslateChange: (value: boolean) => void;
    onExportDatabase: () => void;
    onImportDatabase: (file: File) => void;
    isDirty: boolean;
}

const updateHierarchy = (hierarchy: CategoryHierarchy, path: string[], action: 'add' | 'rename' | 'delete', newValue?: string): CategoryHierarchy => {
    const newHierarchy = JSON.parse(JSON.stringify(hierarchy));
    let currentNode: CategoryNode | null = newHierarchy;

    if (path.length === 0 && action === 'add' && newValue) { // Adding top-level
        if (!newHierarchy[newValue]) {
            newHierarchy[newValue] = null;
        }
        return newHierarchy;
    }

    for (let i = 0; i < path.length - 1; i++) {
        if (currentNode && currentNode[path[i]]) {
            currentNode = currentNode[path[i]];
        } else {
            return newHierarchy; // Path not found
        }
    }

    if (!currentNode) return newHierarchy;
    
    const finalKey = path[path.length - 1];

    switch (action) {
        case 'add':
            if (currentNode[finalKey] === undefined) return newHierarchy; // Parent doesn't exist
            if (currentNode[finalKey] === null) currentNode[finalKey] = {};
            if (newValue && !currentNode[finalKey]![newValue]) {
                currentNode[finalKey]![newValue] = null;
            }
            break;
        case 'rename':
            if (newValue && newValue !== finalKey && !currentNode[newValue]) {
                const value = currentNode[finalKey];
                delete currentNode[finalKey];
                currentNode[newValue] = value;
            }
            break;
        case 'delete':
            delete currentNode[finalKey];
            break;
    }
    
    return newHierarchy;
}

const RecursiveCategoryEditor: React.FC<{
    node: CategoryNode;
    path: string[];
    onEdit: (path: string[], action: 'add' | 'rename' | 'delete', newValue?: string) => void;
}> = ({ node, path, onEdit }) => {
    const [addingTo, setAddingTo] = useState<string | null>(null);
    const [editing, setEditing] = useState<string | null>(null);
    const [inputValue, setInputValue] = useState('');
    
    const handleAdd = (key: string) => {
        if (inputValue.trim()) {
            onEdit([...path, key], 'add', inputValue.trim());
            setInputValue('');
            setAddingTo(null);
        }
    }
    
    const handleRename = (key: string) => {
        if (inputValue.trim()) {
            onEdit([...path, key], 'rename', inputValue.trim());
            setInputValue('');
            setEditing(null);
        }
    }

    return (
        <div className="pl-6">
            {Object.keys(node).sort().map(key => {
                const currentPath = [...path, key];
                return (
                    <div key={key} className="my-2 p-2 rounded-md bg-gray-900/50 group">
                        <div className="flex items-center justify-between">
                            {editing === key ? (
                                <div className="flex-grow flex gap-2">
                                    <input
                                        type="text"
                                        value={inputValue}
                                        onChange={e => setInputValue(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && handleRename(key)}
                                        onBlur={() => { setEditing(null); setInputValue(''); }}
                                        autoFocus
                                        className="bg-gray-700 border border-gray-600 rounded py-1 px-2 text-sm w-full"
                                    />
                                    <button onClick={() => handleRename(key)} className="text-green-400 hover:text-green-300">
                                        <SaveIcon className="w-5 h-5"/>
                                    </button>
                                </div>
                            ) : (
                                <span className="text-gray-300">{key}</span>
                            )}
                            
                            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                {(node[key] === null || typeof node[key] === 'object') && (
                                    <button onClick={() => { setAddingTo(addingTo === key ? null : key); setInputValue(''); }} title="Add subcategory" className={`text-gray-400 ${addingTo === key ? 'text-indigo-400' : 'hover:text-indigo-400'}`}>
                                        <AddIcon className="w-5 h-5" />
                                    </button>
                                )}
                                <button onClick={() => { setEditing(key); setInputValue(key); }} title="Rename" className="text-gray-400 hover:text-yellow-400">
                                    <PencilIcon className="w-5 h-5" />
                                </button>
                                <button onClick={() => onEdit(currentPath, 'delete')} title="Delete" className="text-gray-400 hover:text-red-400">
                                    <DeleteIcon className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                        {addingTo === key && (
                            <div className="mt-2 pl-4 flex gap-2">
                                <input
                                    type="text"
                                    placeholder="New subcategory..."
                                    value={inputValue}
                                    onChange={e => setInputValue(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleAdd(key)}
                                    autoFocus
                                    className="bg-gray-700 border border-gray-600 rounded py-1 px-2 text-sm w-full"
                                />
                                <button onClick={() => handleAdd(key)} className="text-green-400 hover:text-green-300">
                                    <SaveIcon className="w-5 h-5"/>
                                </button>
                            </div>
                        )}
                        {node[key] && (
                            <RecursiveCategoryEditor node={node[key]!} path={currentPath} onEdit={onEdit} />
                        )}
                    </div>
                );
            })}
        </div>
    );
};

export const CategoryManager: React.FC<CategoryManagerProps> = ({ hierarchy, onHierarchyChange, autoTranslate, onAutoTranslateChange, onExportDatabase, onImportDatabase, isDirty }) => {
    const [editedHierarchy, setEditedHierarchy] = useState<CategoryHierarchy>(() => JSON.parse(JSON.stringify(hierarchy)));
    const [editActions, setEditActions] = useState<EditAction[]>([]);
    const [newTopLevelCategory, setNewTopLevelCategory] = useState('');
    const importInputRef = useRef<HTMLInputElement>(null);
    
    useEffect(() => {
        setEditedHierarchy(JSON.parse(JSON.stringify(hierarchy)));
        setEditActions([]);
    }, [hierarchy]);

    const handleEdit = (path: string[], action: 'add' | 'rename' | 'delete', newValue?: string) => {
        if (action === 'rename' && path.length > 0 && newValue && path[path.length - 1] !== newValue) {
            const oldPath = path;
            const newPath = [...path.slice(0, -1), newValue];
            setEditActions(prev => [...prev, {type: 'rename', oldPath, newPath}]);
        }
        setEditedHierarchy(prev => updateHierarchy(prev, path, action, newValue));
    };
    
    const handleAddTopLevel = () => {
        const trimmedValue = newTopLevelCategory.trim();
        if (trimmedValue && !editedHierarchy[trimmedValue]) {
            handleEdit([], 'add', trimmedValue);
            setNewTopLevelCategory('');
        }
    }
    
    const handleSaveCategories = () => {
        onHierarchyChange(editedHierarchy, editActions);
        setEditActions([]);
        alert('Οι αλλαγές στις κατηγορίες αποθηκεύτηκαν!');
    }
    
    const handleImportClick = () => {
        importInputRef.current?.click();
    };

    const handleFileSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            onImportDatabase(file);
        }
        // Reset input value to allow selecting the same file again
        if(event.target) {
            event.target.value = '';
        }
    };

    return (
        <div className="bg-gray-800 rounded-2xl p-6 shadow-lg max-w-4xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-indigo-400">Ρυθμίσεις</h2>
            </div>

            <div className="mb-8 p-4 bg-gray-900/30 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-300 mb-3">Διαχείριση Δεδομένων</h3>
                <p className="text-sm text-gray-400 mb-4">
                    Η εφαρμογή αποθηκεύει αυτόματα την εργασία σας στον περιηγητή σας.
                    Χρησιμοποιήστε τις παρακάτω επιλογές για να δημιουργήσετε φορητά αντίγραφα ασφαλείας (εξαγωγή) ή για να φορτώσετε δεδομένα από ένα αρχείο (εισαγωγή).
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center bg-gray-700/50 p-4 rounded-lg gap-4">
                    <button 
                        onClick={onExportDatabase}
                        className={`w-full sm:w-auto flex-1 flex items-center justify-center gap-2 text-white font-bold py-2 px-4 rounded-lg transition-all duration-300 ${isDirty ? 'bg-yellow-600 hover:bg-yellow-700 animate-pulse' : 'bg-teal-600 hover:bg-teal-700'}`}
                    >
                        <ExportIcon className="w-5 h-5" />
                        <span>{isDirty ? 'Εξαγωγή (Νέες Αλλαγές)' : 'Εξαγωγή Βάσης Δεδομένων'}</span>
                    </button>
                    <button 
                        onClick={handleImportClick}
                        className="w-full sm:w-auto flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg transition-all duration-300"
                    >
                        <UploadIcon className="w-5 h-5" />
                        <span>Εισαγωγή Βάσης Δεδομένων</span>
                    </button>
                    <input
                        type="file"
                        ref={importInputRef}
                        onChange={handleFileSelected}
                        accept=".json"
                        className="hidden"
                    />
                </div>
                 <p className="text-xs text-yellow-400 mt-3 text-center">
                    Προσοχή: Η εισαγωγή θα αντικαταστήσει όλα τα τρέχοντα δεδομένα.
                </p>
            </div>


            <div className="mb-8 p-4 bg-gray-900/30 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-300 mb-3">Γενικές Ρυθμίσεις</h3>
                    <div className="flex items-center justify-between bg-gray-700/50 p-4 rounded-lg">
                    <div>
                        <label htmlFor="auto-translate" className="font-semibold text-gray-200">Αυτόματη Μετάφραση</label>
                        <p className="text-sm text-gray-400">Αυτόματη μετάφραση κειμένου στα Ελληνικά κατά το ανέβασμα, αν εντοπιστεί άλλη γλώσσα.</p>
                    </div>
                    <label htmlFor="auto-translate" className="flex items-center cursor-pointer">
                        <div className="relative">
                            <input
                                id="auto-translate"
                                type="checkbox"
                                className="sr-only"
                                checked={autoTranslate}
                                onChange={() => onAutoTranslateChange(!autoTranslate)}
                            />
                            <div className="block bg-gray-600 w-14 h-8 rounded-full"></div>
                            <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${autoTranslate ? 'transform translate-x-6 bg-indigo-400' : ''}`}></div>
                        </div>
                    </label>
                </div>
            </div>

            <div>
                 <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-gray-300">Διαχείριση Κατηγοριών</h3>
                     <button onClick={handleSaveCategories} className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold py-2 px-4 rounded-lg transition-all duration-300">
                        <SaveIcon className="w-5 h-5"/>
                        <span>Εφαρμογή Αλλαγών</span>
                    </button>
                </div>
                <p className="text-gray-400 mb-6">Προσθέστε, επεξεργαστείτε ή διαγράψτε τις κατηγορίες αρχειοθέτησης. Οι αλλαγές θα εφαρμοστούν στα υπάρχοντα έγγραφα.</p>
                
                <div className="mb-6 flex gap-2">
                    <input 
                        type="text"
                        value={newTopLevelCategory}
                        onChange={(e) => setNewTopLevelCategory(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleAddTopLevel()}
                        placeholder="Νέα κατηγορία κορυφαίου επιπέδου"
                        className="bg-gray-700 border border-gray-600 rounded-lg py-2 px-4 focus:ring-2 focus:ring-indigo-500 focus:outline-none w-full"
                    />
                    <button onClick={handleAddTopLevel} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg transition-all duration-300">
                        <AddIcon className="w-5 h-5" />
                        <span>Προσθήκη</span>
                    </button>
                </div>

                <div className="max-h-[50vh] overflow-y-auto pr-2">
                    <RecursiveCategoryEditor node={editedHierarchy} path={[]} onEdit={handleEdit} />
                </div>
            </div>
        </div>
    );
};

// --- Statistics View ---
interface StatisticsViewProps {
  documents: DocumentRecord[];
  categoryHierarchy: CategoryHierarchy;
  onSelectDocument: (id: string) => void;
}

interface CategoryStat {
    path: string[];
    name: string;
    count: number;
    percentage: number;
}

export const StatisticsView: React.FC<StatisticsViewProps> = ({ documents, categoryHierarchy, onSelectDocument }) => {
    const [selectedCategoryPath, setSelectedCategoryPath] = useState<string[] | null>(null);

    const categoryStats = React.useMemo<CategoryStat[]>(() => {
        const stats: { [key: string]: number } = {};
        const totalDocs = documents.length;

        const traverseHierarchy = (node: CategoryNode, path: string[]) => {
            Object.keys(node).forEach(key => {
                const currentPath = [...path, key];
                const pathString = JSON.stringify(currentPath);
                stats[pathString] = 0; // Initialize all categories with 0
                if(node[key]) {
                    traverseHierarchy(node[key]!, currentPath);
                }
            });
        };
        traverseHierarchy(categoryHierarchy, []);

        documents.forEach(doc => {
            doc.classifications.forEach(classification => {
                // Increment count for the specific path and all its parent paths
                for (let i = 1; i <= classification.path.length; i++) {
                    const subPath = classification.path.slice(0, i);
                    const pathString = JSON.stringify(subPath);
                    if (stats.hasOwnProperty(pathString)) {
                       stats[pathString]++;
                    }
                }
            });
        });

        return Object.entries(stats)
            .map(([pathString, count]) => {
                const path = JSON.parse(pathString);
                return {
                    path,
                    name: path[path.length - 1],
                    count,
                    percentage: totalDocs > 0 ? (count / totalDocs) * 100 : 0,
                };
            })
            .sort((a, b) => b.count - a.count);

    }, [documents, categoryHierarchy]);
    
    const maxCount = React.useMemo(() => Math.max(1, ...categoryStats.map(s => s.count)), [categoryStats]);
    
    const selectedDocuments = React.useMemo(() => {
        if (!selectedCategoryPath) return [];
        return documents.filter(doc => 
            doc.classifications.some(c => {
                const docPath = c.path;
                if (docPath.length < selectedCategoryPath.length) return false;
                return selectedCategoryPath.every((segment, i) => segment === docPath[i]);
            })
        ).sort((a, b) => b.timestamp - a.timestamp);
    }, [documents, selectedCategoryPath]);

    const handleSelectCategory = (path: string[]) => {
        setSelectedCategoryPath(current => JSON.stringify(current) === JSON.stringify(path) ? null : path);
    };

    return (
         <div className="bg-gray-800 rounded-2xl p-6 shadow-lg printable-area">
             <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-indigo-400">Στατιστικά Κατηγοριών</h2>
                <button 
                    onClick={() => window.print()}
                    className="no-print flex items-center gap-2 bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-lg transition-all duration-300"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231a1.125 1.125 0 01-1.12-1.227L6.34 18m11.32 0c0-1.24-.986-2.25-2.21-2.25H8.553c-1.224 0-2.21.99-2.21 2.25m11.32 0c0-1.24-.986-2.25-2.21-2.25H8.553c-1.224 0-2.21.99-2.21 2.25m9.324 0a1.125 1.125 0 100-2.25 1.125 1.125 0 000 2.25z" />
                    </svg>
                    <span>Εκτύπωση</span>
                </button>
             </div>
             
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 print-hide-right-panel">
                {/* Chart and Table */}
                <div className="space-y-6">
                    <div>
                        <h3 className="font-semibold text-lg text-gray-300 mb-3">Ραβδόγραμμα Συχνότητας</h3>
                        <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
                        {categoryStats.filter(s => s.count > 0).map(stat => (
                            <div key={stat.path.join('-')} className="group cursor-pointer" onClick={() => handleSelectCategory(stat.path)}>
                                <div className="text-sm text-gray-400 mb-1" style={{ marginLeft: `${(stat.path.length - 1) * 1}rem`}}>
                                    {stat.name} <span className="text-xs">({stat.count})</span>
                                </div>
                                <div className="bg-gray-700 rounded-full h-4">
                                    <div 
                                        className={`h-4 rounded-full transition-all duration-500 ${JSON.stringify(selectedCategoryPath) === JSON.stringify(stat.path) ? 'bg-yellow-500' : 'bg-indigo-600 group-hover:bg-indigo-500'}`}
                                        style={{ width: `${(stat.count / maxCount) * 100}%`}}
                                    ></div>
                                </div>
                            </div>
                        ))}
                        </div>
                    </div>
                     <div>
                        <h3 className="font-semibold text-lg text-gray-300 mt-8 mb-3">Αναλυτικός Πίνακας</h3>
                        <div className="max-h-96 overflow-y-auto pr-2">
                            <table className="w-full text-sm text-left text-gray-400">
                                <thead className="text-xs text-gray-300 uppercase bg-gray-700/50 sticky top-0">
                                    <tr>
                                        <th scope="col" className="px-4 py-3">Κατηγορία</th>
                                        <th scope="col" className="px-4 py-3 text-right">Πλήθος</th>
                                        <th scope="col" className="px-4 py-3 text-right">Ποσοστό</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {categoryStats.filter(s => s.count > 0).map(stat => (
                                        <tr 
                                            key={stat.path.join('-')} 
                                            className={`border-b border-gray-700 hover:bg-gray-700/50 cursor-pointer ${JSON.stringify(selectedCategoryPath) === JSON.stringify(stat.path) ? 'bg-gray-700' : ''}`}
                                            onClick={() => handleSelectCategory(stat.path)}
                                        >
                                            <td className="px-4 py-2" style={{ paddingLeft: `${1 + (stat.path.length - 1) * 1.5}rem`}}>
                                                {stat.name}
                                            </td>
                                            <td className="px-4 py-2 text-right font-mono">{stat.count}</td>
                                            <td className="px-4 py-2 text-right font-mono">{stat.percentage.toFixed(2)}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Selected Documents */}
                <div>
                    <h3 className="font-semibold text-lg text-gray-300 mb-3">
                       {selectedCategoryPath ? `Έγγραφα στην κατηγορία "${selectedCategoryPath.join(' > ')}"` : 'Επιλέξτε Κατηγορία'}
                    </h3>
                    <div className="bg-gray-900/50 rounded-lg p-4 max-h-[42rem] overflow-y-auto">
                        {selectedCategoryPath ? (
                            selectedDocuments.length > 0 ? (
                                <ul className="space-y-4">
                                    {selectedDocuments.map(doc => (
                                        <li key={doc.id} className="bg-gray-800 p-3 rounded-lg cursor-pointer hover:bg-gray-700/50" onClick={() => onSelectDocument(doc.id)}>
                                            <p className="font-bold text-indigo-400 truncate">{doc.documentIdentity?.title || doc.originalFileName}</p>
                                            <p className="text-xs text-gray-500 mb-2">{doc.documentIdentity?.date}</p>
                                            <p className="text-sm text-gray-400 line-clamp-2">{doc.extractedText}</p>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-gray-500 text-center py-8">Δεν υπάρχουν έγγραφα σε αυτή την κατηγορία.</p>
                            )
                        ) : (
                            <p className="text-gray-500 text-center py-8">Κάντε κλικ σε μια κατηγορία (στο γράφημα ή τον πίνακα) για να δείτε τα σχετικά έγγραφα.</p>
                        )}
                    </div>
                </div>
             </div>
         </div>
    );
};