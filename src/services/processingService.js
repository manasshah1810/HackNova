
import * as pdfjsLib from 'pdfjs-dist';
import JSZip from 'jszip';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { CloudinaryService } from './cloudinaryService';

// Worker setup for PDF.js (Vital for performance/functionality)
// Using local worker copy in public folder for stability
pdfjsLib.GlobalWorkerOptions.workerSrc = window.location.origin + '/pdf.worker.min.mjs';

export const ProcessingService = {
    /**
     * Entry point to process a file for accessibility.
     * @param {string} materialId - Firestore Document ID
     * @param {File} file - Browser File object
     * @param {string} fileType - 'PDF', 'PPT', 'AUDIO'
     * @param {string} classroomName - For Drive Folder
     */
    processFile: async (materialId, file, fileType, classroomName) => {
        try {
            console.log(`Starting processing for ${fileType}...`);
            let textContent = "";
            let meta = {};

            if (fileType === 'PDF') {
                textContent = await ProcessingService.extractTextFromPDF(file);
                meta = { 'processingStatus.textExtracted': true };
            } else if (fileType === 'PPT') {
                textContent = await ProcessingService.extractTextFromPPTX(file);
                meta = { 'processingStatus.textExtracted': true };
            } else if (fileType === 'AUDIO') {
                textContent = await ProcessingService.transcribeAudio(file);
                meta = { 'processingStatus.audioGenerated': true, 'processingStatus.textExtracted': true };
            } else {
                console.log("Unsupported file type for auto-processing");
                return;
            }

            // Update Firestore with the result
            const docRef = doc(db, 'materials', materialId);
            await updateDoc(docRef, {
                extractedText: textContent,
                ...meta,
                updatedAt: serverTimestamp()
            });

            console.log("Processing complete. Text saved.");

            // Step 2: Generate Audio (TTS) -> Store in Drive
            // We only do this if we have text and it's not already AUDIO type
            if (textContent && fileType !== 'AUDIO') {
                await ProcessingService.generateAudio(materialId, textContent, classroomName || "Classroom");
            }

        } catch (error) {
            console.error("Processing Logic Failed:", error);
            // Optionally update status to 'failed'
            const docRef = doc(db, 'materials', materialId);
            await updateDoc(docRef, {
                'processingStatus.error': error.message
            });
        }
    },

    /**
     * Generates TTS audio (Mock/Placeholder) and stores in Cloudinary.
     */
    generateAudio: async (materialId, text, classroomName) => {
        try {
            console.log("Generating Audio for:", materialId);

            const dummyContent = "This is a placeholder for the generated audio file. In a production environment, this would be the MP3 data from Google Cloud TTS.";
            const blob = new Blob([dummyContent], { type: 'text/plain' });

            const fileName = `Audio_Version_${Date.now()}.txt`;
            // Cloudinary expects file object
            const fileObj = new File([blob], fileName, { type: 'text/plain' });

            // Upload to Cloudinary (Folder logic handled inside service if needed, but unsigned usually flattens)
            const cloudData = await CloudinaryService.uploadFile(fileObj);

            // 3. Update Firestore
            const docRef = doc(db, 'materials', materialId);
            await updateDoc(docRef, {
                audioFileId: cloudData.id,
                audioViewLink: cloudData.viewLink,
                'processingStatus.audioGenerated': true
            });

            console.log("Audio generated and uploaded.");

        } catch (e) {
            console.error("Audio Generation Failed:", e);
        }
    },

    /**
     * Extracts text from PDF using PDF.js
     */
    extractTextFromPDF: async (file) => {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        let fullText = "";

        // Iterate pages
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(' ');
            fullText += `--- Page ${i} ---\n${pageText}\n\n`;
        }
        return fullText;
    },

    /**
     * Extracts text from PPTX (zipped XMLs).
     * VERY basic implementation: finds slide XMLs and strips tags.
     */
    extractTextFromPPTX: async (file) => {
        try {
            const zip = new JSZip();
            const content = await zip.loadAsync(file);
            let fullText = "";

            // PPTX slides usually in ppt/slides/slide1.xml, slide2.xml...
            // We need to sort them to be safe, though Object.keys order isn't guaranteed.
            const slideFiles = Object.keys(content.files).filter(path => path.startsWith('ppt/slides/slide') && path.endsWith('.xml'));

            // Sort roughly by number
            slideFiles.sort((a, b) => {
                const numA = parseInt(a.match(/slide(\d+)\.xml/)[1]);
                const numB = parseInt(b.match(/slide(\d+)\.xml/)[1]);
                return numA - numB;
            });

            for (const slidePath of slideFiles) {
                const slideXml = await content.files[slidePath].async('string');
                // Regex to extract text inside <a:t>...</a:t> tags (standard for PPTX text)
                // This is a heuristic.
                const matches = slideXml.match(/<a:t>(.*?)<\/a:t>/g);
                if (matches) {
                    const slideText = matches.map(m => m.replace(/<\/?a:t>/g, '')).join(' ');
                    fullText += `--- Slide ${slidePath.split('/').pop()} ---\n${slideText}\n\n`;
                }
            }

            return fullText || "(No extractable text found in slides)";

        } catch (e) {
            console.warn("PPTX Extraction failed", e);
            throw new Error("Could not parse PPTX file.");
        }
    },

    /**
     * Mock Transcription for Submission Audio (Voice Answer)
     */
    transcribeSubmissionAudio: async (submissionId, file) => {
        try {
            console.log(`Starting transcription for submission ${submissionId}...`);

            // Update status to PROCESSING
            const docRef = doc(db, 'submissions', submissionId);
            await updateDoc(docRef, {
                'transcriptionStatus': 'PROCESSING'
            });

            // Simulate AI delay
            await new Promise(resolve => setTimeout(resolve, 3000));

            // Mock Transcript
            const mockTranscript = `[AI Transcript]
Answer recorded on ${new Date().toLocaleDateString()}.
student: "The answer to the question is that mithochondria is the powerhouse of the cell because..."
[End of Transcript]`;

            // Update Firestore
            await updateDoc(docRef, {
                transcript: mockTranscript,
                transcriptionStatus: 'COMPLETED',
                transcribedAt: serverTimestamp()
            });

            console.log("Transmission complete.");

        } catch (e) {
            console.error("Transcription failed:", e);
            const docRef = doc(db, 'submissions', submissionId);
            await updateDoc(docRef, {
                'transcriptionStatus': 'FAILED',
                'transcriptionError': e.message
            });
        }
    },

    /**
     * Mock Transcription for Study Material Audio
     */
    transcribeAudio: async (file) => {
        // Simulate processing time
        await new Promise(resolve => setTimeout(resolve, 3000));

        return `[AUTOMATED TRANSCRIPT]
        
(00:00) Speaker 1: Welcome to the class. Today we are discussing Quantum Physics.
(00:15) Speaker 1: It's simpler than you think. It's just probability clouds.
(00:30) Speaker 1: Make sure to check the PDF for formulas.

*[Note: This is a simulated transcript. To enable real transcription, connect OpenAI Whisper API or Google Speech-to-Text in ProcessingService.js]*`;
    }
};
