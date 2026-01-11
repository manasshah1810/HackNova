import { db } from "../firebase";
import {
    collection,
    addDoc,
    updateDoc,
    doc,
    serverTimestamp,
    query,
    where,
    getDocs,
    getDoc,
    orderBy
} from "firebase/firestore";

const ASSIGNMENTS_COLLECTION = "assignments";

/**
 * ==========================================
 * ASSIGNMENT DATA MODEL SCHEMA
 * ==========================================
 * 
 * Each document in the 'assignments' collection represents a single task.
 * 
 * Core Fields:
 * - id: string (Auto-generated Firestore ID)
 * - classroomId: string (Reference to classrooms collection)
 * - teacherId: string (Reference to users collection, ensuring ownership)
 * - title: string
 * - type: 'MCQ' | 'WRITTEN'
 * - description: string (Text instructions)
 * - totalMarks: number
 * 
 * Timestamps & Status:
 * - status: 'DRAFT' | 'PUBLISHED' | 'CLOSED'
 * - createdAt: timestamp
 * - publishedAt: timestamp | null
 * - dueDate: timestamp | null
 * 
 * Accessibility & Processing:
 * - accessibility: {
 *      spokenInstructions: boolean, // If true, TTS was requested/generated
 *      textInstructions: boolean,   // If true, simplified text is available
 *      signLanguageVideo: boolean   // Future expansion
 *   }
 * - audioInstructionsUrl: string | null (Link to generated audio of the description)
 * - processingStatus: {
 *      audioGenerated: boolean,
 *      error: string | null
 *   }
 * 
 * Content (Flexible based on Type):
 * - questions: Array<{
 *      id: string,
 *      questionText: string,
 *      options: Array<string>,
 *      correctOptionIndex: number,
 *      marks: number
 *   }> (Only for MCQ)
 * 
 * - attachments: Array<{
 *      name: string,
 *      url: string,
 *      type: 'PDF' | 'IMAGE' | 'AUDIO'
 *   }>
 * 
 * Future Expansion Slots:
 * - settings: {
 *      allowLateSubmission: boolean,
 *      maxAttempts: number
 *   }
 */

export const AssignmentService = {

    /**
     * Creates a new assignment draft.
     * @param {Object} data - The assignment data object
     * @returns {Promise<string>} - The ID of the created assignment
     */
    createAssignment: async (data) => {
        try {
            const {
                classroomId,
                teacherId,
                title,
                type = 'WRITTEN',
                description = '',
                totalMarks = 100,
                dueDate = null
            } = data;

            if (!classroomId || !teacherId || !title) {
                throw new Error("Missing required fields: classroomId, teacherId, or title");
            }

            const docData = {
                classroomId,
                teacherId,
                title,
                type,
                description,
                totalMarks,
                status: 'DRAFT',
                createdAt: serverTimestamp(),
                publishedAt: null,
                dueDate: dueDate ? new Date(dueDate) : null, // Ensure Date object

                // Accessibility Defaults
                accessibility: {
                    spokenInstructions: true, // Default to true for our use case
                    textInstructions: true
                },
                audioInstructionsUrl: null,
                processingStatus: {
                    audioGenerated: false,
                    error: null
                },

                // Content placeholders
                questions: [],
                attachments: [],

                // Future-proofing
                settings: {
                    allowLateSubmission: true,
                    maxAttempts: 1
                }
            };

            const docRef = await addDoc(collection(db, ASSIGNMENTS_COLLECTION), docData);
            console.log("Assignment created with ID:", docRef.id);
            return docRef.id;

        } catch (error) {
            console.error("Error creating assignment:", error);
            throw error;
        }
    },

    /**
     * Retrieves all assignments for a specific classroom.
     * Supports filtering by status (optional).
     */
    getClassroomAssignments: async (classroomId, statusFilter = null) => {
        try {
            let q = query(
                collection(db, ASSIGNMENTS_COLLECTION),
                where("classroomId", "==", classroomId)
            );

            if (statusFilter) {
                q = query(
                    collection(db, ASSIGNMENTS_COLLECTION),
                    where("classroomId", "==", classroomId),
                    where("status", "==", statusFilter)
                );
            }

            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error("Error fetching assignments:", error);
            // Index might be needed for compound queries (classroomId + status + order)
            throw error;
        }
    },

    /**
     * Fetches a single assignment by ID.
     */
    getAssignmentById: async (assignmentId) => {
        try {
            const docRef = doc(db, ASSIGNMENTS_COLLECTION, assignmentId);
            const snapshot = await getDoc(docRef);
            if (snapshot.exists()) {
                return { id: snapshot.id, ...snapshot.data() };
            }
            return null;
        } catch (error) {
            console.error("Error fetching assignment:", error);
            throw error;
        }
    },

    /**
     * Publishes a draft assignment.
     */
    publishAssignment: async (assignmentId) => {
        try {
            await AssignmentService.updateAssignment(assignmentId, {
                status: 'PUBLISHED',
                publishedAt: serverTimestamp() // Set strict server time
            });
        } catch (error) {
            console.error("Error publishing assignment:", error);
            throw error;
        }
    },

    /**
     * Closes an assignment (no more submissions).
     */
    closeAssignment: async (assignmentId) => {
        try {
            await AssignmentService.updateAssignment(assignmentId, {
                status: 'CLOSED'
            });
        } catch (error) {
            console.error("Error closing assignment:", error);
            throw error;
        }
    },

    /**
     * Retrieves visible assignments for students (Scheduled logic applied here).
     * Filters out DRAFTs.
     */
    getStudentAssignments: async (classroomId) => {
        try {
            // Students should only see PUBLISHED or CLOSED (for history)
            // Composite index might be required for 'in' query, so we query filtered by classroom
            // and filter in memory if 'in' is tricky without index, OR just prompt strictly Published.

            // Let's rely on client-side filtering of the snapshot for simplicity in hackathon 
            // if complex indexes aren't set up.
            // BUT for security, we should ideally query.
            // Let's query WHERE status != DRAFT. Firestore doesn't support != well.
            // We'll query all for classroom and filter in code for now to save index setup time, 
            // or do two queries.

            const q = query(
                collection(db, ASSIGNMENTS_COLLECTION),
                where("classroomId", "==", classroomId)
            );

            const snapshot = await getDocs(q);
            const all = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            // Filter: Allow PUBLISHED or CLOSED. Hide DRAFT.
            return all.filter(a => a.status !== 'DRAFT');

        } catch (error) {
            console.error("Error fetching student assignments:", error);
            throw error;
        }
    },

    /**
     * Updates an assignment.
     * Can be used to publish (status='PUBLISHED') or edit content.
     */
    updateAssignment: async (assignmentId, updates) => {
        try {
            const docRef = doc(db, ASSIGNMENTS_COLLECTION, assignmentId);
            await updateDoc(docRef, {
                ...updates,
                updatedAt: serverTimestamp()
            });
        } catch (error) {
            console.error("Error updating assignment:", error);
            throw error;
        }
    },

    /**
     * Updates the audio instruction URL after processing.
     */
    updateAudioInstructions: async (assignmentId, url) => {
        try {
            const docRef = doc(db, ASSIGNMENTS_COLLECTION, assignmentId);
            await updateDoc(docRef, {
                audioInstructionsUrl: url,
                'accessibility.spokenInstructions': true,
                'processingStatus.audioGenerated': true
            });
        } catch (error) {
            console.error("Error updating audio instructions:", error);
            throw error;
        }
    }
};
