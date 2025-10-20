import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { ProcessIcon, DeleteIcon, UploadIcon, FileIcon } from './Icons';

interface ImageProcessorProps {
  onProcessFiles: (files: File[]) => void;
  isProcessing: boolean;
}

type FileWithPreview = {
  file: File;
  preview: string;
};

// Limit the number of files that can be processed at once
const MAX_FILES = 20;

export const ImageProcessor: React.FC<ImageProcessorProps> = ({ onProcessFiles, isProcessing }) => {
  const [files, setFiles] = useState<FileWithPreview[]>([]);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[], rejectedFiles: any[]) => {
    setError(null);
    if (rejectedFiles.length > 0) {
        setError(` απορρίφθηκαν κάποια αρχεία. Υποστηρίζονται μόνο εικόνες, PDF, DOCX, και αρχεία κειμένου.`);
    }

    if (files.length + acceptedFiles.length > MAX_FILES) {
        setError(`Μπορείτε να ανεβάσετε μέχρι ${MAX_FILES} αρχεία ταυτόχρονα.`);
        return;
    }

    const newFilesWithPreview = acceptedFiles.map(file => ({
        file,
        preview: URL.createObjectURL(file)
    }));

    setFiles(prev => [...prev, ...newFilesWithPreview]);
  }, [files.length]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
        'image/jpeg': [],
        'image/png': [],
        'image/gif': [],
        'image/webp': [],
        'application/pdf': [],
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
        'text/plain': ['.txt'],
    }
  });

  const handleRemoveFile = (fileName: string) => {
    setFiles(prev => {
        const newFiles = prev.filter(f => f.file.name !== fileName);
        // Revoke object URL to prevent memory leaks
        const fileToRemove = prev.find(f => f.file.name === fileName);
        if (fileToRemove) {
            URL.revokeObjectURL(fileToRemove.preview);
        }
        return newFiles;
    });
  };
  
  const handleProcessAll = () => {
    if (files.length > 0) {
      onProcessFiles(files.map(f => f.file));
    }
  };

  const handleClearAll = () => {
    files.forEach(f => URL.revokeObjectURL(f.preview));
    setFiles([]);
    setError(null);
  };
  
  return (
    <div className="bg-gray-800 rounded-2xl p-6 shadow-lg">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <h2 className="text-2xl font-bold text-indigo-400 mb-4">Ανέβασμα & Επεξεργασία Εγγράφου</h2>
          <div 
            {...getRootProps()} 
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${isDragActive ? 'border-indigo-500 bg-gray-700/50' : 'border-gray-600 hover:border-gray-500'}`}
          >
            <input {...getInputProps()} />
            <UploadIcon className="w-12 h-12 mx-auto text-gray-500 mb-4" />
            {isDragActive ? (
              <p>Αφήστε τα αρχεία εδώ...</p>
            ) : (
              <p>Σύρετε & αποθέστε αρχεία εδώ, ή κάντε κλικ για επιλογή</p>
            )}
            <p className="text-xs text-gray-500 mt-2">Υποστηρίζονται: Εικόνες, PDF, DOCX, TXT (έως {MAX_FILES} αρχεία)</p>
          </div>
          {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
        </div>
        
        <div>
           <h3 className="text-xl font-bold text-indigo-400 mb-4">Αρχεία σε αναμονή ({files.length})</h3>
           {files.length > 0 ? (
            <>
              <div className="space-y-3 max-h-60 overflow-y-auto pr-2 bg-gray-900/50 p-3 rounded-lg">
                {files.map(({ file, preview }) => (
                  <div key={file.name} className="flex items-center justify-between bg-gray-700/50 p-2 rounded-lg">
                    <div className="flex items-center gap-3 overflow-hidden">
                        {file.type.startsWith('image/') ? (
                           <img src={preview} alt={file.name} className="w-10 h-10 rounded object-cover flex-shrink-0" />
                        ) : (
                           <FileIcon className="w-8 h-8 text-gray-400 flex-shrink-0" />
                        )}
                        <span className="truncate text-gray-300 text-sm">{file.name}</span>
                    </div>
                    <button onClick={() => handleRemoveFile(file.name)} disabled={isProcessing} className="text-gray-500 hover:text-red-500 disabled:opacity-50 flex-shrink-0">
                        <DeleteIcon className="w-5 h-5"/>
                    </button>
                  </div>
                ))}
              </div>
              
              <div className="mt-4 flex justify-end gap-4">
                <button onClick={handleClearAll} disabled={isProcessing} className="text-gray-400 hover:text-white disabled:opacity-50">
                    Καθαρισμός Όλων
                </button>
                <button 
                  onClick={handleProcessAll} 
                  disabled={isProcessing || files.length === 0}
                  className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg transition-all duration-300 disabled:bg-indigo-800 disabled:cursor-not-allowed"
                >
                  <ProcessIcon className="w-5 h-5"/>
                  <span>{isProcessing ? 'Επεξεργασία...' : `Έναρξη Επεξεργασίας (${files.length})`}</span>
                </button>
              </div>
            </>
           ) : (
             <div className="flex items-center justify-center h-full text-gray-500 bg-gray-900/50 rounded-lg">
                <p>Δεν υπάρχουν αρχεία σε αναμονή.</p>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};