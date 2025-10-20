import { GoogleGenAI, Type } from "@google/genai";
import { DocumentIdentity, Classification, CategoryHierarchy } from "../types";

// Initialize GoogleGenAI with API key from environment variables as per guidelines.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const baseIdentitySchema = {
    title: { type: Type.STRING, description: 'Ένας πιθανός τίτλος για το έγγραφο, αν εντοπίζεται ευκρινώς στο κείμενο.' },
    date: { type: Type.STRING, description: 'Η ημερομηνία/χρονολογία του εγγράφου (π.χ., "15/10/2023").' },
    protocolNumber: { type: Type.STRING, description: 'Ο αριθμός πρωτοκόλλου, αν υπάρχει (π.χ., "Α.Π. 12345").' },
    author: { type: Type.STRING, description: 'Ο συντάκτης ή η αρχή που εξέδωσε το έγγραφο.' },
    place: { type: Type.STRING, description: 'Ο τόπος όπου συντάχθηκε το έγγραφο (π.χ., "Αθήνα").' },
    recipient: { type: Type.STRING, description: 'Ο παραλήπτης/αποδέκτης του εγγράφου.' },
    archiveInfo: { type: Type.STRING, description: 'Πληροφορίες αρχειοθέτησης όπως φάκελος, αρχείο, ή αριθμός φωτογραφίας.' },
};

const baseClassificationsSchema = {
    type: Type.ARRAY,
    description: 'Μια λίστα με όλες τις σχετικές ταξινομήσεις για το έγγραφο. Κάθε ταξινόμηση είναι ένας πίνακας από strings που αναπαριστά το μονοπάτι στην ιεραρχία.',
    items: {
        type: Type.OBJECT,
        properties: {
            path: {
                type: Type.ARRAY,
                description: 'Ένας πίνακας από strings που αντιστοιχεί στο μονοπάτι της κατηγορίας, π.χ., ["Οικονομικά", "Λογαριασμοί", "Ρεύμα"].',
                items: { type: Type.STRING }
            }
        },
        required: ['path']
    },
};

const imageAnalysisSchema = {
  type: Type.OBJECT,
  properties: {
    extractedText: {
      type: Type.STRING,
      description: 'Το πλήρες κείμενο που εξάχθηκε από το αρχείο εικόνας.',
    },
    classifications: baseClassificationsSchema,
    documentIdentity: {
        type: Type.OBJECT,
        description: 'Μεταδεδομένα σχετικά με την ταυτότητα του ίδιου του εγγράφου. Αν κάποιο στοιχείο δεν εντοπίζεται, το αντίστοιχο πεδίο πρέπει να είναι ένα κενό string.',
        properties: baseIdentitySchema,
    }
  },
  required: ['extractedText', 'classifications', 'documentIdentity'],
};

const textAnalysisSchema = {
    type: Type.OBJECT,
    properties: {
      classifications: baseClassificationsSchema,
      documentIdentity: {
          type: Type.OBJECT,
          description: 'Μεταδεδομένα σχετικά με την ταυτότητα του ίδιου του εγγράφου. Αν κάποιο στοιχείο δεν εντοπίζεται, το αντίστοιχο πεδίο πρέπει να είναι ένα κενό string.',
          properties: baseIdentitySchema,
      }
    },
    required: ['classifications', 'documentIdentity'],
  };


const createImagePrompt = (categoryHierarchy: CategoryHierarchy) => {
    const categoriesForPrompt = JSON.stringify(categoryHierarchy, null, 2);
    return `Είσαι ένας βοηθός αρχειοθέτησης. Ο στόχος σου είναι να αναλύσεις το αρχείο εικόνας που παρέχεται.
1. Εξαγωγή κειμένου: Εξήγαγε όλο το κείμενο που περιέχεται στην εικόνα με ακρίβεια.
2. Εξαγωγή Μεταδεδομένων: Εντόπισε και κατέγραψε τα παρακάτω στοιχεία ταυτότητας του εγγράφου: Τίτλος, Χρονολογία, Αριθμός Πρωτοκόλλου, Συντάκτης, Τόπος Σύνταξης, Παραλήπτης, και Πληροφορίες Αρχειοθέτησης. Αν κάποιο στοιχείο δεν υπάρχει, άφησε το αντίστοιχο πεδίο ως κενό string ("").
3. Βάσει του περιεχομένου του κειμένου, ταξινόμησε το έγγραφο. Ένα έγγραφο μπορεί να ανήκει σε ΠΟΛΛΑΠΛΕΣ κατηγορίες.
4. Η ταξινόμηση πρέπει να είναι ένα μονοπάτι (path) μέσα στην παρεχόμενη ιεραρχική δομή. Για παράδειγμα, μια έγκυρη ταξινόμηση είναι ένα αντικείμενο με ένα κλειδί "path" και τιμή ["Οικονομικά", "Λογαριασμοί", "Ρεύμα"].
5. ΠΡΕΠΕΙ να επιλέξεις ΜΟΝΟ από τις υπάρχουσες κατηγορίες. Αν τίποτα δεν ταιριάζει, χρησιμοποίησε το μονοπάτι ['Άλλο', 'Γενικά', 'Διάφορα'].
6. Επίστρεψε μια λίστα JSON με ΟΛΕΣ τις σχετικές ταξινομήσεις που εντόπισες.

Δομή Κατηγοριών:
${categoriesForPrompt}

7. Επίστρεψε το αποτέλεσμα ΑΠΟΚΛΕΙΣΤΙΚΑ σε μορφή JSON, ακολουθώντας το παρεχόμενο σχήμα. Μην προσθέσεις markdown ( GREEK: \`\`\`json ... \`\`\` ).`;
}

const createTextPrompt = (categoryHierarchy: CategoryHierarchy) => {
    const categoriesForPrompt = JSON.stringify(categoryHierarchy, null, 2);
    return `Είσαι ένας βοηθός αρχειοθέτησης. Ο στόχος σου είναι να αναλύσεις το κείμενο που παρέχεται.
1. Εξαγωγή Μεταδεδομένων: Εντόπισε και κατέγραψε τα παρακάτω στοιχεία ταυτότητας του εγγράφου από το κείμενο: Τίτλος, Χρονολογία, Αριθμός Πρωτοκόλλου, Συντάκτης, Τόπος Σύνταξης, Παραλήπτης, και Πληροφορίες Αρχειοθέτησης. Αν κάποιο στοιχείο δεν υπάρχει, άφησε το αντίστοιχο πεδίο ως κενό string ("").
2. Βάσει του περιεχομένου του κειμένου, ταξινόμησε το έγγραφο. Ένα έγγραφο μπορεί να ανήκει σε ΠΟΛΛΑΠΛΕΣ κατηγορίες.
3. Η ταξινόμηση πρέπει να είναι ένα μονοπάτι (path) μέσα στην παρεχόμενη ιεραρχική δομή. Για παράδειγμα, μια έγκυρη ταξινόμηση είναι ένα αντικείμενο με ένα κλειδί "path" και τιμή ["Οικονομικά", "Λογαριασμοί", "Ρεύμα"].
4. ΠΡΕΠΕΙ να επιλέξεις ΜΟΝΟ από τις υπάρχουσες κατηγορίες. Αν τίποτα δεν ταιριάζει, χρησιμοποίησε το μονοπάτι ['Άλλο', 'Γενικά', 'Διάφορα'].
5. Επίστρεψε μια λίστα JSON με ΟΛΕΣ τις σχετικές ταξινομήσεις που εντόπισες.

Δομή Κατηγοριών:
${categoriesForPrompt}

6. Επίστρεψε το αποτέλεσμα ΑΠΟΚΛΕΙΣΤΙΚΑ σε μορφή JSON, ακολουθώντας το παρεχόμενο σχήμα. Μην προσθέσεις markdown ( GREEK: \`\`\`json ... \`\`\` ).`;
}


export interface TextAnalysisResult {
    classifications: Classification[];
    documentIdentity: DocumentIdentity;
}

export interface ImageAnalysisResult extends TextAnalysisResult {
    extractedText: string;
}

const validateResult = (result: any) => {
    if (
        !Array.isArray(result.classifications) ||
        typeof result.documentIdentity !== 'object' ||
        result.documentIdentity === null
    ) {
        throw new Error('Η απάντηση του AI δεν έχει τη σωστή δομή.');
    }
    for (const cls of result.classifications) {
        if (!cls.path || !Array.isArray(cls.path) || !cls.path.every(p => typeof p === 'string')) {
            throw new Error('Ένα αντικείμενο ταξινόμησης έχει λανθασμένη δομή μονοπατιού.');
        }
    }
};

export const categorizeText = async (
    text: string,
    categoryHierarchy: CategoryHierarchy
): Promise<TextAnalysisResult> => {
    try {
        const prompt = createTextPrompt(categoryHierarchy);
        const fullPrompt = `${prompt}\n\nΚείμενο προς ανάλυση:\n---\n${text}\n---`;
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [{ text: fullPrompt }] },
            config: {
                responseMimeType: 'application/json',
                responseSchema: textAnalysisSchema,
            }
        });

        const jsonString = response.text;
        const result = JSON.parse(jsonString);
        validateResult(result);
        return result;

    } catch (error) {
        console.error("Σφάλμα κατά την επικοινωνία με το Gemini API (categorizeText):", error);
        if (error instanceof Error) {
            throw new Error(`Αποτυχία επεξεργασίας κειμένου: ${error.message}`);
        }
        throw new Error('Προέκυψε ένα άγνωστο σφάλμα κατά την επεξεργασία του κειμένου.');
    }
}


export const extractAndCategorizeImage = async (
  base64FileContent: string,
  mimeType: string,
  categoryHierarchy: CategoryHierarchy
): Promise<ImageAnalysisResult> => {
  try {
    const filePart = {
      inlineData: {
        data: base64FileContent,
        mimeType,
      },
    };

    const textPart = {
      text: createImagePrompt(categoryHierarchy),
    };
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [filePart, textPart] },
        config: {
            responseMimeType: 'application/json',
            responseSchema: imageAnalysisSchema,
        }
    });

    const jsonString = response.text;
    const result = JSON.parse(jsonString);

    validateResult(result);
    if (typeof result.extractedText !== 'string') {
        throw new Error('Η απάντηση του AI δεν περιέχει το εξαγμένο κείμενο.');
    }
    
    return result;

  } catch (error) {
    console.error("Σφάλμα κατά την επικοινωνία με το Gemini API (extractAndCategorizeImage):", error);
    if (error instanceof Error) {
        throw new Error(`Αποτυχία επεξεργασίας εικόνας: ${error.message}`);
    }
    throw new Error('Προέκυψε ένα άγνωστο σφάλμα κατά την επεξεργασία της εικόνας.');
  }
};

export const translateText = async (
    textToTranslate: string,
    targetLanguage: string = "Ελληνικά"
): Promise<string> => {
    try {
        const prompt = `Translate the following text into ${targetLanguage}.
Return ONLY the translated text, without any introductory phrases, explanations, or markdown formatting.

Text to translate:
---
${textToTranslate}
---
`;
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [{ text: prompt }] },
        });

        return response.text.trim();

    } catch (error) {
        console.error("Σφάλμα κατά την επικοινωνία με το Gemini API (translateText):", error);
        if (error instanceof Error) {
            throw new Error(`Η μετάφραση του κειμένου απέτυχε: ${error.message}`);
        }
        throw new Error('Προέκυψε ένα άγνωστο σφάλμα κατά τη μετάφραση.');
    }
}

export const detectLanguage = async (
    textToAnalyze: string
): Promise<string> => {
    try {
        const prompt = `Identify the language of the following text. Respond with only the name of the language in English (e.g., "Greek", "English", "German"). If you cannot determine the language, respond with "Unknown".

Text to analyze:
---
${textToAnalyze.substring(0, 500)}
---
`;
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [{ text: prompt }] },
        });

        return response.text.trim();

    } catch (error) {
        console.error("Σφάλμα κατά την επικοινωνία με το Gemini API (detectLanguage):", error);
        if (error instanceof Error) {
            throw new Error(`Η ανίχνευση γλώσσας απέτυχε: ${error.message}`);
        }
        throw new Error('Προέκυψε ένα άγνωστο σφάλμα κατά την ανίχνευση γλώσσας.');
    }
}