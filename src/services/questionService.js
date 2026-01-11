
/**
 * ==========================================
 * QUESTION DATA MODEL SCHEMA
 * ==========================================
 * 
 * NOTE: While Questions can be stored as an array inside the Assignment document
 * (as shown in the AssignmentService.js), storing them as a SUB-COLLECTION 
 * is more scalable for larger assignments (e.g., 50+ questions) and allows 
 * for granular updates without rewriting the entire assignment document.
 * 
 * Collection Path: `assignments/{assignmentId}/questions/{questionId}`
 * 
 * Core Fields:
 * - id: string (Auto-generated Firestore ID)
 * - assignmentId: string (Parent Reference)
 * - type: 'MCQ' | 'WRITTEN'
 * - text: string (The main question prompt)
 * - description: string (Optional, longer context/instructions)
 * - marks: number
 * - orderIndex: number (For sorting: 1, 2, 3...)
 * 
 * MCQ Specific Fields:
 * - options: Array<{
 *      index: number,      // 1, 2, 3, 4 (Numeric for keypad accessibility)
 *      text: string,       // "Paris"
 *      isCorrect: boolean  // true/false (SECRET: Don't send to student client if possible, or filter on backend)
 *   }>
 * 
 * Written/Open-Ended Specific Fields:
 * - allowedInputMethods: Array<'TEXT' | 'IMAGE' | 'AUDIO'>
 *   // e.g., ['TEXT', 'AUDIO'] means student can type or record voice.
 * - referenceMedia: {
 *      url: string,
 *      type: 'IMAGE' | 'AUDIO',
 *      altText: string // CRITICAL for accessibility
 *   } | null 
 *   // Teacher can upload an image/audio as part of the question prompt.
 * 
 * Accessibility:
 * - audioPromptUrl: string | null (TTS version of the question text)
 */

import {
    collection,
    addDoc,
    getDocs,
    query,
    orderBy,
    where,
    deleteDoc,
    doc,
    updateDoc
} from "firebase/firestore";
import { db } from "../firebase";

const QUESTIONS_SUBCOLLECTION = "questions";

export const QuestionService = {
    /**
     * Adds a question to an assignment.
     * @param {string} assignmentId 
     * @param {Object} questionData 
     */
    addQuestion: async (assignmentId, questionData) => {
        try {
            const {
                type = 'MCQ',
                text,
                marks = 1,
                orderIndex = 0,
                options = [], // For MCQ
                allowedInputMethods = ['TEXT'] // For Written
            } = questionData;

            if (!assignmentId || !text) throw new Error("Missing assignment ID or question text");

            // Validate MCQ constraints
            if (type === 'MCQ' && (!options || options.length < 2)) {
                console.warn("MCQ should have at least 2 options.");
            }

            // Clean options to ensure numeric indexing
            const formattedOptions = type === 'MCQ' ? options.map((opt, i) => ({
                index: i + 1, // Enforce 1-based indexing for keypad
                text: opt.text,
                isCorrect: !!opt.isCorrect // Ensure boolean
            })) : [];

            // Add to subcollection
            const colRef = collection(db, `assignments/${assignmentId}/${QUESTIONS_SUBCOLLECTION}`);

            const docData = {
                assignmentId,
                type,
                text,
                description: questionData.description || "",
                marks: Number(marks),
                orderIndex: Number(orderIndex),

                // MCQ Data
                options: formattedOptions,

                // Written Data
                allowedInputMethods,

                // Accessibility
                referenceMedia: questionData.referenceMedia || null,
                audioPromptUrl: null // Placeholder for future TTS generation
            };

            const docRef = await addDoc(colRef, docData);
            return docRef.id;

        } catch (error) {
            console.error("Error adding question:", error);
            throw error;
        }
    },

    /**
     * Fetches all questions for an assignment, sorted by orderIndex.
     * @param {string} assignmentId 
     * @param {boolean} isStudent - If true, strips 'isCorrect' from options (Security)
     */
    getAssignmentQuestions: async (assignmentId, isStudent = false) => {
        try {
            const colRef = collection(db, `assignments/${assignmentId}/${QUESTIONS_SUBCOLLECTION}`);
            const q = query(colRef, orderBy("orderIndex", "asc"));
            const snapshot = await getDocs(q);

            return snapshot.docs.map(doc => {
                const data = doc.data();

                // Security: Strip 'isCorrect' info for students
                if (isStudent && data.type === 'MCQ' && data.options) {
                    data.options = data.options.map(opt => ({
                        index: opt.index,
                        text: opt.text
                        // isCorrect removed
                    }));
                }

                return { id: doc.id, ...data };
            });
        } catch (error) {
            console.error("Error fetching questions:", error);
            throw error;
        }
    },

    /**
     * Updates specific fields of a question.
     */
    updateQuestion: async (assignmentId, questionId, updates) => {
        try {
            const docRef = doc(db, `assignments/${assignmentId}/${QUESTIONS_SUBCOLLECTION}`, questionId);
            await updateDoc(docRef, updates);
        } catch (error) {
            console.error("Error updating question:", error);
            throw error;
        }
    },

    /**
     * Deletes a question.
     */
    deleteQuestion: async (assignmentId, questionId) => {
        try {
            const docRef = doc(db, `assignments/${assignmentId}/${QUESTIONS_SUBCOLLECTION}`, questionId);
            await deleteDoc(docRef);
        } catch (error) {
            console.error("Error deleting question:", error);
            throw error;
        }
    }
};
