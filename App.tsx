import React, { useState, useCallback, useEffect } from 'react';
import { DocumentRecord, CategoryHierarchy, DEFAULT_CATEGORY_HIERARCHY, EditAction } from './types';
import { ImageProcessor } from './components/ImageProcessor';
import { CatalogView, ProcessingStatus } from './components/CatalogView';
import { DocumentDetailView } from './components/DocumentDetailView';
import { CategoryManager, StatisticsView } from './components/CategoryManager';
import { MindMapView } from './components/MindMapView';
import { CatalogIcon, SettingsIcon, MindMapIcon, UploadIcon, StatisticsIcon } from './components/Icons';
import { extractAndCategorizeImage, categorizeText, translateText, detectLanguage, ImageAnalysisResult, TextAnalysisResult } from './services/geminiService';
import useLocalStorage from './hooks/useLocalStorage';


// Declare global variables for external libraries to resolve "Cannot find name" errors.
declare var pdfjsLib: any;
declare var mammoth: any;


type View = 'upload' | 'catalog' | 'detail' | 'settings' | 'mindmap' | 'stats';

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

const initialProcessingState: ProcessingState = {
  inProgress: false,
  totalFiles: 0,
  processedFiles: 0,
  currentFileName: '',
  results: { succeeded: 0, replaced: 0, failed: 0, skipped: 0 },
};

function App() {
  const [documents, setDocuments] = useLocalStorage<DocumentRecord[]>('archivist_ai_documents', []);
  const [categoryHierarchy, setCategoryHierarchy] = useLocalStorage<CategoryHierarchy>('archivist_ai_categories', DEFAULT_CATEGORY_HIERARCHY);
  const [autoTranslate, setAutoTranslate] = useLocalStorage<boolean>('archivist_ai_settings_autotranslate', false);
  const [isDirty, setIsDirty] = useState(false);
  
  const [currentView, setCurrentView] = useState<View>(documents.length > 0 ? 'catalog' : 'upload');
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null);

  const [processingState, setProcessingState] = useState<ProcessingState>(initialProcessingState);
  const [showSummary, setShowSummary] = useState(false);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (isDirty) {
        event.preventDefault();
        // Standard for modern browsers, the custom message is often ignored.
        event.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isDirty]);
  
    // Wrapped state setters to automatically flag changes
    const setDocumentsAndDirty = (value: React.SetStateAction<DocumentRecord[]>) => {
        setDocuments(value);
        setIsDirty(true);
    };
    const setCategoryHierarchyAndDirty = (value: React.SetStateAction<CategoryHierarchy>) => {
        setCategoryHierarchy(value);
        setIsDirty(true);
    };
    const setAutoTranslateAndDirty = (value: React.SetStateAction<boolean>) => {
        setAutoTranslate(value);
        setIsDirty(true);
    };
  
  const handleExportDatabase = () => {
    try {
        const appState = {
            documents,
            categoryHierarchy,
            settings: { autoTranslate },
            schemaVersion: 1,
            exportTimestamp: Date.now(),
        };
        const jsonString = JSON.stringify(appState, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const date = new Date().toISOString().slice(0, 10);
        a.download = `archivist_ai_backup_${date}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        alert('Η εξαγωγή της βάσης δεδομένων ολοκληρώθηκε με επιτυχία!');
        setIsDirty(false); // Reset dirty state after successful export
    } catch (error) {
        console.error("Database export failed:", error);
        alert(`Η εξαγωγή απέτυχε: ${(error as Error).message}`);
    }
  };

  const handleImportDatabase = (file: File) => {
    if (!window.confirm('Είστε σίγουροι ότι θέλετε να εισαγάγετε ένα νέο αρχείο; Αυτή η ενέργεια θα αντικαταστήσει ΟΛΑ τα τρέχοντα δεδομένα σας.')) {
        return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const result = event.target?.result;
            if (typeof result !== 'string') {
                throw new Error('Το αρχείο δεν μπορεί να διαβαστεί.');
            }
            const newState = JSON.parse(result);
            
            // Basic validation
            if (newState.documents && Array.isArray(newState.documents) &&
                newState.categoryHierarchy && typeof newState.categoryHierarchy === 'object' &&
                newState.settings && typeof newState.settings.autoTranslate === 'boolean') {
                
                setDocumentsAndDirty(newState.documents);
                setCategoryHierarchyAndDirty(newState.categoryHierarchy);
                setAutoTranslateAndDirty(newState.settings.autoTranslate);
                alert('Η εισαγωγή της βάσης δεδομένων ολοκληρώθηκε με επιτυχία!');
                setCurrentView('catalog'); // Navigate to catalog to show new data
            } else {
                throw new Error('Το αρχείο δεν έχει τη σωστή δομή.');
            }
        } catch (error) {
            console.error("Database import failed:", error);
            alert(`Η εισαγωγή απέτυχε: ${(error as Error).message}`);
        }
    };
    reader.onerror = () => {
        alert('Αποτυχία ανάγνωσης αρχείου.');
    };
    reader.readAsText(file);
  };


  const handleAddOrUpdateDocument = (newDocument: DocumentRecord, existingDocumentId?: string) => {
    setDocumentsAndDirty(prev => {
      if (existingDocumentId) {
        return prev.map(doc => doc.id === existingDocumentId ? { ...newDocument, id: existingDocumentId } : doc);
      }
      // Avoid adding duplicates if something went wrong
      if (prev.some(d => d.id === newDocument.id)) return prev;
      return [newDocument, ...prev];
    });
  };
  
  const handleDeleteDocument = (id: string) => {
    setDocumentsAndDirty(prev => prev.filter(doc => doc.id !== id));
    if (selectedDocumentId === id) {
        setCurrentView('catalog');
        setSelectedDocumentId(null);
    }
  };
  
  const handleCategoryHierarchyChange = (newHierarchy: CategoryHierarchy, actions: EditAction[]) => {
    setCategoryHierarchyAndDirty(newHierarchy);

    if (actions.length > 0) {
        setDocumentsAndDirty(prevDocs => {
            return prevDocs.map(doc => {
                const newClassifications = doc.classifications.flatMap(c => {
                    for (const action of actions) {
                        if (action.type === 'rename') {
                            const { oldPath, newPath } = action;
                            if (c.path.length >= oldPath.length && oldPath.every((seg, i) => seg === c.path[i])) {
                                return [{ path: [...newPath, ...c.path.slice(oldPath.length)] }];
                            }
                        }
                    }
                    return [c];
                });
                const uniquePaths = new Set(newClassifications.map(c => JSON.stringify(c.path)));
                return { ...doc, classifications: Array.from(uniquePaths).map(p => ({ path: JSON.parse(p) as string[] })) };
            });
        });
    }
  };

  const handleSelectDocument = (id: string) => {
    setSelectedDocumentId(id);
    setCurrentView('detail');
  };
  
  const handleBack = () => {
    setCurrentView('catalog');
    setSelectedDocumentId(null);
  }

  const handleProcessFiles = useCallback(async (files: File[]) => {
    setProcessingState({
      inProgress: true,
      totalFiles: files.length,
      processedFiles: 0,
      currentFileName: files[0]?.name || '',
      results: { succeeded: 0, replaced: 0, failed: 0, skipped: 0 },
    });
    setShowSummary(false);

    let currentResults = { succeeded: 0, replaced: 0, failed: 0, skipped: 0 };

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setProcessingState(prev => ({
            ...prev,
            processedFiles: i,
            currentFileName: file.name,
        }));

        try {
            // --- Step 1: Prepare content and initial data ---
            let extractedText: string | null = null;
            let fileContent: string = '';
            const mimeType = file.type;

            if (mimeType.startsWith('image/')) {
                fileContent = await new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.readAsDataURL(file);
                    reader.onload = () => resolve((reader.result as string).split(',')[1]);
                    reader.onerror = error => reject(error);
                });
            } else { // pdf, docx, txt
                const arrayBuffer = await file.arrayBuffer();
                if (mimeType === 'application/pdf') {
                    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
                    let text = '';
                    for (let j = 1; j <= pdf.numPages; j++) {
                        const page = await pdf.getPage(j);
                        const content = await page.getTextContent();
                        text += content.items.map((item: any) => item.str).join(' ');
                    }
                    extractedText = text;
                } else if (mimeType.includes('wordprocessingml')) {
                    const result = await mammoth.extractRawText({ arrayBuffer });
                    extractedText = result.value;
                } else {
                    extractedText = await file.text();
                }
            }

            // --- Step 2: AI Analysis (Text Extraction for images & Classification for all) ---
            let analysisResult: ImageAnalysisResult | TextAnalysisResult;
            if (mimeType.startsWith('image/')) {
                analysisResult = await extractAndCategorizeImage(fileContent, mimeType, categoryHierarchy);
                extractedText = (analysisResult as ImageAnalysisResult).extractedText;
            } else {
                analysisResult = await categorizeText(extractedText!, categoryHierarchy);
            }

            // --- Step 3: Duplicate Checks ---
            let documentToReplaceId: string | undefined;
            const existingByName = documents.find(doc => doc.originalFileName === file.name);
            if (existingByName) {
                if (window.confirm(`Το αρχείο "${file.name}" υπάρχει ήδη. Θέλετε να το αντικαταστήσετε;`)) {
                    documentToReplaceId = existingByName.id;
                } else {
                    currentResults.skipped++;
                    continue;
                }
            }
             // Additional duplicate checks can be added here as before

            // --- Step 4: Auto-translate if enabled ---
            let translatedText: string | undefined = undefined;
            let sourceLanguage: string | undefined = undefined;

            if (autoTranslate && extractedText && extractedText.trim().length > 0) {
                try {
                    sourceLanguage = await detectLanguage(extractedText);
                    if (sourceLanguage && sourceLanguage.toLowerCase() !== 'greek' && sourceLanguage.toLowerCase() !== 'unknown') {
                        translatedText = await translateText(extractedText, "Ελληνικά");
                    }
                } catch (langError) {
                    console.error(`Failed to detect language or translate for ${file.name}:`, langError);
                }
            }

            // --- Step 5: Create and Save Record ---
            const dataUrl = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.readAsDataURL(file);
                reader.onload = () => resolve(reader.result as string);
                reader.onerror = error => reject(error);
            });

            const newRecord: DocumentRecord = {
                id: crypto.randomUUID(),
                image: dataUrl,
                mimeType: file.type,
                originalFileName: file.name,
                extractedText: extractedText || '',
                translatedText,
                sourceLanguage,
                classifications: analysisResult.classifications,
                documentIdentity: {
                  ...analysisResult.documentIdentity,
                  originalFileName: file.name,
                },
                timestamp: Date.now(),
            };

            handleAddOrUpdateDocument(newRecord, documentToReplaceId);

            if (documentToReplaceId) {
                currentResults.replaced++;
            } else {
                currentResults.succeeded++;
            }
        } catch (error) {
            console.error(`Αποτυχία επεξεργασίας του αρχείου ${file.name}:`, error);
            currentResults.failed++;
        }
    }

    setProcessingState({
        inProgress: false,
        totalFiles: files.length,
        processedFiles: files.length,
        currentFileName: '',
        results: currentResults,
    });
    setShowSummary(true);
    setCurrentView('catalog');
  }, [documents, categoryHierarchy, autoTranslate, setDocuments, setCategoryHierarchy, setAutoTranslate]);

  const selectedDocument = documents.find(doc => doc.id === selectedDocumentId);

  const NavButton: React.FC<{
      targetView: View;
      label: string;
      icon: React.ReactNode;
  }> = ({ targetView, label, icon }) => (
      <button
          onClick={() => setCurrentView(targetView)}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors text-sm sm:text-base ${
              currentView === targetView || (currentView === 'detail' && targetView === 'catalog')
              ? 'bg-indigo-600 text-white'
              : 'text-gray-400 hover:bg-gray-700 hover:text-white'
          }`}
          title={label}
      >
          {icon}
          <span className="hidden sm:inline">{label}</span>
      </button>
  );

  return (
    <div className="bg-gray-900 text-white min-h-screen font-sans flex flex-col">
      <header className="bg-gray-800/80 backdrop-blur-sm sticky top-0 z-40 shadow-lg">
        <nav className="container mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setCurrentView('upload')}>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-100">Archivist AI</h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <NavButton targetView="upload" label="Ανέβασμα" icon={<UploadIcon className="w-5 h-5" />} />
            <NavButton targetView="catalog" label="Κατάλογος" icon={<CatalogIcon className="w-5 h-5" />} />
            <NavButton targetView="mindmap" label="Χάρτης" icon={<MindMapIcon className="w-5 h-5" />} />
            <NavButton targetView="stats" label="Στατιστικά" icon={<StatisticsIcon className="w-5 h-5" />} />
            <NavButton targetView="settings" label="Ρυθμίσεις" icon={<SettingsIcon className="w-5 h-5" />} />
          </div>
        </nav>
      </header>

      <main className="container mx-auto p-4 md:p-8 flex-grow">
        {currentView === 'upload' && (
        <ImageProcessor
            onProcessFiles={handleProcessFiles}
            isProcessing={processingState.inProgress}
        />
        )}
        {currentView === 'catalog' && (
        <CatalogView 
            documents={documents} 
            onSelectDocument={handleSelectDocument}
            categoryHierarchy={categoryHierarchy}
            onDeleteDocument={handleDeleteDocument}
            translateText={translateText}
            onGoToUpload={() => setCurrentView('upload')}
        />
        )}
        {currentView === 'detail' && selectedDocument && (
        <DocumentDetailView 
            document={selectedDocument}
            onBack={handleBack}
            onUpdate={(doc) => handleAddOrUpdateDocument(doc, doc.id)}
            onDelete={handleDeleteDocument}
            categoryHierarchy={categoryHierarchy}
        />
        )}
        {currentView === 'settings' && (
        <CategoryManager 
            hierarchy={categoryHierarchy}
            onHierarchyChange={handleCategoryHierarchyChange}
            autoTranslate={autoTranslate}
            onAutoTranslateChange={setAutoTranslateAndDirty}
            onExportDatabase={handleExportDatabase}
            onImportDatabase={handleImportDatabase}
            isDirty={isDirty}
        />
        )}
        {currentView === 'mindmap' && (
            <MindMapView
                hierarchy={categoryHierarchy}
                onSelectCategory={(path) => {
                    // This feature is not implemented in CatalogView, but could be.
                    // For now, it just navigates back.
                    setCurrentView('catalog');
                }}
            />
        )}
        {currentView === 'stats' && (
            <StatisticsView
                documents={documents}
                categoryHierarchy={categoryHierarchy}
                onSelectDocument={handleSelectDocument}
            />
        )}
      </main>
      <ProcessingStatus
        state={processingState}
        showSummary={showSummary}
        onCloseSummary={() => setShowSummary(false)}
      />
    </div>
  );
}

export default App;