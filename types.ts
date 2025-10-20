import React from 'react';

export interface DocumentIdentity {
  originalFileName: string;
  title: string;
  date: string;
  protocolNumber: string;
  author: string;
  place: string;
  recipient: string;
  archiveInfo: string;
}

export interface Classification {
  path: string[];
}

export interface DocumentRecord {
  id: string;
  image: string; // base64 data URL
  mimeType: string; // MIME type of the file
  originalFileName?: string; // The original filename of the uploaded file
  extractedText: string;
  translatedText?: string; // The translated text (if any)
  sourceLanguage?: string; // The detected source language
  classifications: Classification[];
  documentIdentity?: DocumentIdentity; // Metadata about the document itself
  timestamp: number;
}


// New recursive type for category hierarchy
export type CategoryNode = {
  [key: string]: CategoryNode | null;
};
export type CategoryHierarchy = CategoryNode;

export type EditAction = {
    type: 'rename';
    oldPath: string[];
    newPath: string[];
}

export const DEFAULT_CATEGORY_HIERARCHY: CategoryHierarchy = {
    "ΣΤΟΙΧΕΙΑ ΓΙΑ ΕΛΛΗΝΕΣ ΣΤΗ ΓΕΡΜΑΝΙΑ": {
        "ΣΤΟΙΧΕΙΑ ΓΙΑ ΕΛΛΗΝΕΣ ΓΕΝΙΚΑ ΚΑΙ ΓΙΑ ΕΛΛΗΝΕΣ ΕΡΓΑΤΕΣ (ΑΡΙΘΜΟΙ, ΚΑΤΑΝΟΜΗ, ΕΠΑΓΓΕΛΜΑΤΑ, ΜΟΡΦΩΣΗ, ΠΑΛΙΝΝΟΣΤΗΣΗ Κ.ΛΠ.)": null,
        "ΕΡΓΟΔΟΣΙΑ": null,
        "ΔΙΑΜΑΧΕΣ ΜΕΤΑΞΥ ΕΛΛΗΝΩΝ - ΕΠΕΙΣΟΔΙΑ / ΣΥΓΚΡΟΥΣΕΙΣ ΜΕΤΑΞΥ ΠΟΛΙΤΙΚΩΝ ΟΜΑΔΩΝ": null,
        "ΑΛΛΗΛΕΓΓΥΗ ΜΕ ΓΕΡΜΑΝΟΥΣ/ΑΛΛΟΥΣ ΞΕΝΟΥΣ": null,
        "ΕΛΕΓΧΟΣ ΜΕΙΟΝΟΤΗΤΩΝ (ΕΛΛΗΝΕΣ ΠΟΛΙΤΕΣ ΣΛΑΒΟΦΩΝΟΙ, ΜΟΥΣΟΥΛΜΑΝΟΙ, ΜΑΡΤΥΡΕΣ ΤΟΥ ΙΕΧΩΒΑ Κ.Α.)": null
    },
    "ΔΡΑΣΗ ΚΑΙ ΦΟΡΕΙΣ ΤΟΥ ΓΕΡΜΑΝΙΚΟΥ ΚΡΑΤΟΥΣ": {
        "ΦΟΡΕΙΣ/ΕΝΕΡΓΕΙΕΣ ΓΕΡΜΑΝΙΚΟΥ ΚΡΑΤΟΥΣ (1960-1981)": null,
        "ΠΟΛΙΤΙΚΟ-ΙΔΕΟΛΟΓΙΚΟΣ ΕΛΕΓΧΟΣ ΜΕΤΑΝΑΣΤΩΝ / ΚΟΜΜΟΥΝΙΣΤΙΚΟΣ ΚΙΝΔΥΝΟΣ": null,
        "ΑΣΤΥΝΟΜΕΥΣΗ, ΥΠΗΡΕΣΙΕΣ ΕΘΝΙΚΗΣ ΑΣΦΑΛΕΙΑΣ, ΔΙΚΤΥΟ ΧΑΦΙΕΔΩΝ (ΔΙΕΡΜΗΝΕΙΣ;)": null,
        "ΔΙΑΦΟΡΟΠΟΙΗΣΕΙΣ ΟΜΟΣΠΟΝΔΙΑΚΗΣ ΚΥΒΕΡΝΗΣΗΣ ΜΕ ΚΡΑΤΙΔΙΑΚΕΣ": null,
        "ΔΙΑΦΟΡΟΠΟΙΗΣΕΙΣ ΜΕΤΑΞΥ ΚΡΑΤΙΔΙΑΚΩΝ ΚΥΒΕΡΝΗΣΕΩΝ": null,
        "ΔΙΑΦΩΝΙΕΣ/ΣΥΓΚΡΟΥΣΕΙΣ ΜΕΤΑΞΥ ΥΠΟΥΡΓΕΙΩΝ-ΦΟΡΕΩΝ (ΟΜΟΣΠΟΝΔΙΑΚΩΝ/ΚΡΑΤΙΔΙΑΚΩΝ)": null,
        "ΑΠΕΛΑΣΕΙΣ/ΜΗ ΑΝΑΝΕΩΣΗ ΑΔΕΙΩΝ": null,
        "ΧΟΡΗΓΗΣΗ ΑΣΥΛΟΥ ΕΠΙ ΧΟΥΝΤΑΣ": null,
        "WEST GERMANY’S FEDERAL INTELLIGENCE SERVICE (BND)": null,
        "FEDERAL MINISTRY OF THE INTERIOR (BUNDESINNENMINISTERIUM)": null,
        "FEDERAL MINISTRY FOR INTRA-GERMAN ISSUES (BMG)": null
    },
    "ΔΡΑΣΗ ΚΑΙ ΦΟΡΕΙΣ ΤΟΥ ΕΛΛΗΝΙΚΟΥ ΚΡΑΤΟΥΣ": {
        "ΦΟΡΕΙΣ-ΕΝΕΡΓΕΙΕΣ ΕΛΛΗΝΙΚΟΥ ΚΡΑΤΟΥΣ (1960-1981)": null,
        "ΕΛΛΗΝΙΚΕΣ ΥΠΗΡΕΣΙΕΣ ΣΤΗ ΓΕΡΜΑΝΙΑ ΚΑΙ ΚΟΜΜΟΥΝΙΣΤΙΚΟΣ ΚΙΝΔΥΝΟΣ (ΠΡΕΣΒΕΙΑ, ΠΡΟΞΕΝΕΙΑ, Κ.Α.)": null,
        "ΕΛΕΓΧΟΣ, ΑΣΤΥΝΟΜΕΥΣΗ, ΣΤΡΑΤΙΩΤΙΚΟΙ ΑΚΟΛΟΥΘΟΙ, ΚΥΠ, ΔΙΚΤΥΟ ΧΑΦΙΕΔΩΝ": null,
        "ΔΙΑΦΩΝΙΕΣ/ΣΥΓΚΡΟΥΣΕΙΣ ΜΕΤΑΞΥ ΥΠΟΥΡΓΕΙΩΝ-ΦΟΡΕΩΝ": null,
        "ΑΦΑΙΡΕΣΗ ΔΙΑΒΑΤΗΡΙΩΝ/ΙΘΑΓΕΝΕΙΑΣ (ΜΗ ΑΝΑΝΕΩΣΗ, ΔΙΑΚΟΠΗ ΣΥΝΑΛΛΑΓΜΑΤΟΣ, ΠΡΟΤΑΣΕΙΣ ΓΙΑ ΑΠΕΛΑΣΗ, ΖΗΤΗΜΑΤΑ ΣΤΡΑΤΟΛΟΓΙΑΣ Κ.Α.)": null
    },
    "ΔΙΠΛΕΣ ΣΧΕΣΕΙΣ & ΣΥΝΕΡΓΑΣΙΑ": {
        "ΣΧΕΣΕΙΣ ΓΕΡΜΑΝΙΚΟΥ ΚΡΑΤΟΥΣ ΜΕ ΕΛΛΗΝΙΚΟ ΚΡΑΤΟΣ-ΕΛΛΗΝΙΚΕΣ ΥΠΗΡΕΣΙΕΣ ΣΤΗ ΓΕΡΜΑΝΙΑ": null,
        "ΣΧΕΣΕΙΣ ΕΛΛΗΝΙΚΟΥ ΚΡΑΤΟΥΣ ΜΕ ΓΕΡΜΑΝΙΚΟ ΚΡΑΤΟΣ - ΥΠΗΡΕΣΙΕΣ ΣΤΗ ΓΕΡΜΑΝΙΑ": null
    },
    "ΠΟΛΙΤΙΚΟΙ ΚΑΙ ΕΚΚΛΗΣΙΑΣΤΙΚΟΙ ΦΟΡΕΙΣ": {
        "ΓΕΡΜΑΝΙΚΑ ΚΟΜΜΑΤΑ - ΣΥΝΔΙΚΑΤΑ": null,
        "ΔΙΑΦΟΡΟΠΟΙΗΣΗ ΓΕΡΜΑΝΙΚΩΝ ΠΟΛΙΤΙΚΩΝ ΚΟΜΜΑΤΩΝ + ΣΥΝΔΙΚΑΤΩΝ (CDU-SPD, ΠΡΟ/ΕΠΙ ΧΟΥΝΤΑΣ)": null,
        "ΠΟΛΙΤΙΚΑ ΚΟΜΜΑΤΑ ΚΑΙ ΦΟΡΕΙΣ ΕΛΛΗΝΩΝ (ΚΟΙΝΟΤΗΤΕΣ/ΣΥΛΛΟΓΟΙ/ΟΜΟΣΠΟΝΔΙΕΣ Κ.Α.)": null,
        "ΕΡΕ/ΕΘΝΙΚΟΦΡΟΝΕΣ – ΧΟΥΝΤΙΚΟΙ/ΕΦΕΔΡΟΙ ΑΞΙΩΜΑΤΙΚΟΙ": null,
        "ΚΚΕ-ΕΔΑ-ΛΑΜΠΡΑΚΗΔΕΣ (ΑΛΛΕΣ ΑΡΙΣΤΕΡΕΣ ΟΡΓΑΝΩΣΕΙΣ)": null,
        "ΕΝΩΣΗ ΚΕΝΤΡΟΥ-ΕΔΗΝ-ΣΟΣΙΑΛΙΣΤΙΚΗ ΛΕΣΧΗ": null,
        "ΠΑΣΟΚ": null,
        "ΕΥΑΓΓΕΛΙΚΗ ΕΚΚΛΗΣΙΑ ΚΑΙ ΚΟΜΜΟΥΝΙΣΤΙΚΟΣ ΚΙΝΔΥΝΟΣ": null
    },
    "ΜΕΣΑ ΕΝΗΜΕΡΩΣΗΣ & ΠΡΟΠΑΓΑΝΔΑ": {
        "ΠΡΟΠΑΓΑΝΔΑ ΣΤΑ ΕΛΛΗΝΙΚΑ: ΚΥΒΕΡΝΗΤΙΚΗ - ΚΟΜΜΟΥΝΙΣΤΙΚΗ-ΑΝΤΙΚΥΒΕΡΝΗΤΙΚΗ-ΑΝΤΙΔΙΚΤΑΤΟΡΙΚΗ": null,
        "ΑΝΤΙΜΕΤΩΠΙΣΗ ΡΑΔΙΟΦΩΝΙΚΩΝ ΣΤΑΘΜΩΝ ΑΝΑΤΟΛΙΚΗΣ ΕΥΡΩΠΗΣ (ΓΕΡΜΑΝΙΑ/ΕΛΛΑΔΑ)": null,
        "ΡΑΔΙΟΦΩΝΑ-ΤΗΛΕΟΠΤΙΚΕΣ ΕΚΠΟΜΠΕΣ-ΕΦΗΜΕΡΙΔΕΣ ΣΤΑ ΕΛΛΗΝΙΚΑ": null,
        "ΔΗΜΟΣΙΟΓΡΑΦΟΙ: ΜΑΘΙΟΠΟΥΛΟΣ-ΒΟΥΚΕΛΑΤΟΣ-ΜΠΑΚΟΓΙΑΝΝΗΣ Κ.Α.": null,
        "VOLKSBUND FÜR FRIEDEN UND FREIHEIT E.V. (1950-1970), CIAS (1956), ΕΦΗΜ. ΕΛΛΗΝΙΚΗ, COMITÉ EUROPÉEN PAIX ET LIBERTÉ (1951)": null
    },
    "ΖΗΤΗΜΑΤΑ ΠΟΥ ΣΧΕΤΙΖΟΝΤΑΙ ΜΕ ΤΗΝ ΚΥΠΡΟ ΚΑΙ ΤΟ ΚΥΠΡΙΑΚΟ": null,
    "ΑΛΛΑ ΠΟΥ ΔΕΝ ΕΝΤΑΣΣΟΝΤΑΙ ΣΤΙΣ ΛΟΙΠΕΣ ΚΑΤΗΓΟΡΙΕΣ": null
};