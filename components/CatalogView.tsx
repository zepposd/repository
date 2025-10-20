import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { DocumentRecord, CategoryHierarchy, DocumentIdentity } from '../types';
import { CategoryFilter } from './CategoryFilter';
import { FileIcon, DeleteIcon, ExportIcon, UploadIcon } from './Icons';

interface CatalogViewProps {
  documents: DocumentRecord[];
  onSelectDocument: (id: string) => void;
  onDeleteDocument: (id: string) => void;
  categoryHierarchy: CategoryHierarchy;
  translateText: (text: string, lang: string) => Promise<string>;
  onGoToUpload: () => void;
}

interface ProcessingState {
  inProgress: boolean;
  totalFiles: number;
  processedFiles: number;
  currentFileName: string;
  results: {
    succeeded: number;
    replaced: number;
    failed: number;
    skipped: number;
  };
}

interface ProcessingStatusProps {
    state: ProcessingState;
    showSummary: boolean;
    onCloseSummary: () => void;
}

const DocumentCard: React.FC<{
    document: DocumentRecord;
    onSelect: (id: string) => void;
    onDelete: (id: string) => void;
}> = ({ document, onSelect, onDelete }) => {
    
    const handleDeleteClick = (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent card's onClick from firing
        if (window.confirm(`Είστε σίγουροι ότι θέλετε να διαγράψετε το έγγραφο "${document.documentIdentity?.title || document.originalFileName}"?`)) {
            onDelete(document.id);
        }
    };

    return (
        <div 
            onClick={() => onSelect(document.id)}
            className="bg-gray-800 rounded-lg overflow-hidden shadow-lg cursor-pointer group transform hover:-translate-y-1 transition-all duration-300 flex flex-col"
        >
            <div className="relative h-48 w-full bg-gray-700 flex items-center justify-center overflow-hidden">
                {document.mimeType.startsWith('image/') ? (
                    <img src={document.image} alt={document.documentIdentity?.title || 'Document'} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                ) : (
                    <div className="text-gray-500 text-center p-4">
                        <FileIcon className="h-16 w-16 mx-auto"/>
                        <p className="mt-2 text-sm">{document.mimeType}</p>
                    </div>
                )}
                 <button 
                    onClick={handleDeleteClick}
                    className="absolute top-2 right-2 bg-black/50 hover:bg-red-600 text-white rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    title="Διαγραφή Εγγράφου"
                >
                    <DeleteIcon className="w-5 h-5"/>
                </button>
            </div>
            <div className="p-4 flex-grow">
                <h3 className="text-base font-bold text-gray-200 truncate group-hover:text-indigo-400 transition-colors">
                    {document.documentIdentity?.title || document.originalFileName || 'Untitled Document'}
                </h3>
                <p className="text-sm text-gray-400">{document.documentIdentity?.date || new Date(document.timestamp).toLocaleDateString()}</p>
            </div>
        </div>
    );
};

const MassExportMenu: React.FC<{
    onExport: (format: 'txt' | 'xlsx', type: 'original' | 'translated') => void;
    isExporting: boolean;
}> = ({ onExport, isExporting }) => {
    const [isOpen, setIsOpen] = useState(false);
    const wrapperRef = React.useRef<HTMLDivElement>(null);

     React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleExport = (format: 'txt' | 'xlsx', type: 'original' | 'translated') => {
        onExport(format, type);
        setIsOpen(false);
    }
    
    return (
        <div className="relative" ref={wrapperRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                disabled={isExporting}
                className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg py-2 px-4 focus:ring-2 focus:ring-teal-500 focus:outline-none w-full md:w-auto justify-center disabled:bg-teal-800 disabled:cursor-wait"
            >
                <ExportIcon className="w-5 h-5" />
                <span>{isExporting ? 'Εξαγωγή...' : 'Μαζική Εξαγωγή'}</span>
            </button>
            {isOpen && (
                 <div className="absolute z-20 mt-2 w-64 bg-gray-800 border border-gray-700 rounded-lg shadow-xl right-0 p-2">
                     <p className="text-xs text-gray-400 px-2 pb-2">Εξαγωγή Πρωτότυπων</p>
                     <button onClick={() => handleExport('txt', 'original')} className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 rounded">σε TXT</button>
                     <button onClick={() => handleExport('xlsx', 'original')} className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 rounded">σε Excel</button>
                     <div className="border-t border-gray-700 my-2"></div>
                     <p className="text-xs text-gray-400 px-2 pb-2">Εξαγωγή Μεταφράσεων (ΕΛ)</p>
                     <button onClick={() => handleExport('txt', 'translated')} className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 rounded">σε TXT</button>
                     <button onClick={() => handleExport('xlsx', 'translated')} className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 rounded">σε Excel</button>
                 </div>
            )}
        </div>
    );
};

export const ProcessingStatus: React.FC<ProcessingStatusProps> = ({ state, showSummary, onCloseSummary }) => {
    if (!state.inProgress && !showSummary) return null;

    if (showSummary) {
        return (
            <div className="fixed bottom-0 right-0 left-0 sm:left-auto sm:bottom-4 sm:right-4 bg-gray-800 border-t-4 border-indigo-500 shadow-2xl rounded-t-lg sm:rounded-lg z-50 max-w-md w-full sm:w-auto">
                 <div className="p-6">
                    <h3 className="font-bold text-lg text-white mb-2">Η Επεξεργασία Ολοκληρώθηκε</h3>
                    <ul className="text-gray-300 space-y-1 text-sm">
                        <li><span className="font-semibold text-green-400">{state.results.succeeded}</span> αρχεία προστέθηκαν.</li>
                        <li><span className="font-semibold text-yellow-400">{state.results.replaced}</span> αρχεία αντικαταστάθηκαν.</li>
                        <li><span className="font-semibold text-gray-400">{state.results.skipped}</span> αρχεία παραλείφθηκαν.</li>
                        <li><span className="font-semibold text-red-400">{state.results.failed}</span> αρχεία απέτυχαν.</li>
                    </ul>
                    <div className="mt-4 text-right">
                        <button onClick={onCloseSummary} className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-lg text-sm">Κλείσιμο</button>
                    </div>
                 </div>
            </div>
        );
    }
    
    const progress = state.totalFiles > 0 ? (state.processedFiles / state.totalFiles) * 100 : 0;
    
    return (
        <div className="fixed bottom-0 left-0 right-0 bg-gray-800 p-4 border-t border-gray-700 shadow-lg z-50">
            <div className="container mx-auto">
                <p className="text-sm text-indigo-300 mb-1">Επεξεργασία {state.processedFiles + 1} από {state.totalFiles}: <span className="font-mono">{state.currentFileName}</span></p>
                <div className="w-full bg-gray-700 rounded-full h-2.5">
                    <div className="bg-indigo-600 h-2.5 rounded-full" style={{ width: `${progress}%`, transition: 'width 0.5s ease' }}></div>
                </div>
            </div>
        </div>
    );
};

const getFormattedContent = (doc: DocumentRecord, type: 'original' | 'translated', translatedText?: string) => {
    const identityLabels: { [key in keyof DocumentIdentity]: string } = {
        originalFileName: 'Όνομα Αρχείου', title: 'Τίτλος', date: 'Ημερομηνία', protocolNumber: 'Αρ. Πρωτοκόλλου',
        author: 'Εκδότης/Συντάκτης', recipient: 'Παραλήπτης', place: 'Τόπος', archiveInfo: 'Πληροφορίες Αρχειοθέτησης'
    };
    
    let output = `--- ΤΑΥΤΟΤΗΤΑ ΕΓΓΡΑΦΟΥ ---\n`;
    if (doc.documentIdentity) {
        Object.entries(doc.documentIdentity).forEach(([key, value]) => {
             output += `${identityLabels[key as keyof DocumentIdentity] || key}: ${value || '-'}\n`;
        });
    }
    output += `\n--- ΚΕΙΜΕΝΟ (${type === 'original' ? 'ΠΡΩΤΟΤΥΠΟ' : 'ΜΕΤΑΦΡΑΣΜΕΝΟ'}) ---\n`;
    output += (type === 'translated' ? translatedText : doc.extractedText) || 'Δεν υπάρχει διαθέσιμο κείμενο.';
    output += `\n\n================================\n\n`;
    return output;
}

export const CatalogView: React.FC<CatalogViewProps> = ({ documents, onSelectDocument, onDeleteDocument, categoryHierarchy, translateText, onGoToUpload }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilters, setSelectedFilters] = useState<string[][]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState('');

  const filteredDocuments = useMemo(() => {
    return documents
      .filter(doc => {
        const lowerSearch = searchTerm.toLowerCase();
        const matchesSearch =
          (doc.documentIdentity?.title?.toLowerCase().includes(lowerSearch)) ||
          (doc.extractedText?.toLowerCase().includes(lowerSearch)) ||
          (doc.originalFileName?.toLowerCase().includes(lowerSearch));
        
        if (!matchesSearch) return false;

        if (selectedFilters.length === 0) return true;
        
        return selectedFilters.some(filterPath => 
            doc.classifications.some(classification => {
                const docPath = classification.path;
                if (docPath.length < filterPath.length) return false;
                return filterPath.every((segment, i) => segment === docPath[i]);
            })
        );
      })
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [documents, searchTerm, selectedFilters]);
  
  const handleMassExport = async (format: 'txt' | 'xlsx', type: 'original' | 'translated') => {
      if (documents.length === 0) {
          alert('Δεν υπάρχουν έγγραφα για εξαγωγή.');
          return;
      }
      setIsExporting(true);
      setExportMessage('Προετοιμασία εξαγωγής...');
      
      try {
          const contentParts: any[] = [];
          const allDocs = documents.sort((a, b) => a.timestamp - b.timestamp); // Oldest first

          for(let i=0; i < allDocs.length; i++) {
              const doc = allDocs[i];
              let textToUse = doc.extractedText;
              
              if(type === 'translated') {
                  setExportMessage(`Μετάφραση ${i+1}/${allDocs.length}: ${doc.originalFileName}`);
                  try {
                      textToUse = await translateText(doc.extractedText, "Ελληνικά");
                  } catch (e) {
                      console.error(`Translation failed for ${doc.originalFileName}`, e);
                      textToUse = `Η ΜΕΤΑΦΡΑΣΗ ΑΠΕΤΥΧΕ: ${ (e as Error).message }`;
                  }
              }
              
              if (format === 'txt') {
                  contentParts.push(getFormattedContent(doc, type, textToUse));
              } else { // xlsx
// FIX: Ensure identity is typed correctly to avoid property access errors on a potentially empty object.
                   const identity: Partial<DocumentIdentity> = doc.documentIdentity || {};
                   contentParts.push({
                      'Όνομα Αρχείου': identity.originalFileName || '',
                      'Τίτλος': identity.title || '',
                      'Ημερομηνία': identity.date || '',
                      'Αρ. Πρωτοκόλλου': identity.protocolNumber || '',
                      'Εκδότης/Συντάκτης': identity.author || '',
                      'Παραλήπτης': identity.recipient || '',
                      'Τόπος': identity.place || '',
                      'Πληροφορίες Αρχειοθέτησης': identity.archiveInfo || '',
                      'Κατηγορίες': doc.classifications.map(c => c.path.join(' > ')).join('; '),
                      'Κείμενο': textToUse,
                   });
              }
          }
          
          setExportMessage('Δημιουργία αρχείου...');

          if (format === 'txt') {
              const blob = new Blob(contentParts, { type: 'text/plain;charset=utf-8' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `mass_export_${type}.txt`;
              a.click();
              URL.revokeObjectURL(url);
          } else { // xlsx
              const ws = XLSX.utils.json_to_sheet(contentParts);
              const wb = XLSX.utils.book_new();
              XLSX.utils.book_append_sheet(wb, ws, "Documents");
              XLSX.writeFile(wb, `mass_export_${type}.xlsx`);
          }

      } catch (error) {
          console.error("Mass export failed:", error);
          alert(`Η μαζική εξαγωγή απέτυχε: ${(error as Error).message}`);
      } finally {
          setIsExporting(false);
          setExportMessage('');
      }
  };


  return (
    <div className="bg-gray-800 rounded-2xl p-6 shadow-lg">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <h2 className="text-2xl font-bold text-indigo-400">Κατάλογος Εγγράφων ({filteredDocuments.length})</h2>
        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
            <input
                type="text"
                placeholder="Αναζήτηση..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-gray-900 border border-gray-700 rounded-lg py-2 px-4 focus:ring-2 focus:ring-indigo-500 focus:outline-none w-full md:w-64"
            />
            <CategoryFilter 
                hierarchy={categoryHierarchy}
                selectedFilters={selectedFilters}
                onFilterChange={setSelectedFilters}
            />
            <MassExportMenu onExport={handleMassExport} isExporting={isExporting} />
        </div>
      </div>
      
      {isExporting && <p className="text-center text-yellow-400 mb-4">{exportMessage}</p>}
      
      {documents.length === 0 ? (
        <div className="text-center py-16 text-gray-500 flex flex-col items-center">
            <FileIcon className="w-20 h-20 mx-auto mb-6 text-gray-600" />
            <h3 className="text-2xl font-bold text-gray-300">Ο κατάλογός σας είναι άδειος</h3>
            <p className="mt-2 max-w-md">Φαίνεται ότι δεν έχετε προσθέσει ακόμη έγγραφα. Ξεκινήστε την ψηφιοποίηση και την οργάνωση τώρα!</p>
            <button
                onClick={onGoToUpload}
                className="mt-6 flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition-all duration-300"
            >
                <UploadIcon className="w-5 h-5"/>
                <span>Ανέβασμα Πρώτου Εγγράφου</span>
            </button>
        </div>
      ) : filteredDocuments.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {filteredDocuments.map(doc => (
            <DocumentCard key={doc.id} document={doc} onSelect={onSelectDocument} onDelete={onDeleteDocument} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 text-gray-500">
          <p>Δεν βρέθηκαν έγγραφα που να ταιριάζουν με τα κριτήρια αναζήτησης.</p>
        </div>
      )}
    </div>
  );
};