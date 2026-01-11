import { db } from "../firebase";
import {
    collection,
    addDoc,
    setDoc,
    doc,
    getDoc,
    serverTimestamp,
    query,
    where,
    getDocs,
    runTransaction
} from "firebase/firestore";

const SUBMISSIONS_COLLECTION = "submissions"; // Top-level vs sub-collection? 
// Let's use subcollection for simpler security rules 'assignments/{aid}/submissions/{sid}'
// Actually, top level collection is easier for "Get all my submissions across classes".
// Let's stick to subcollection 'assignments/{id}/submissions' to keep data local to assignment
// But wait, key requirement: "Store each MCQ submission as a structured Firestore document linked to...".
// Single collection `submissions` is often better for querying "All submissions by Student X".
// Let's do TOP LEVEL `submissions` collection, with `assignmentId` field.
// Doc ID can be `${assignmentId}_${studentId}` to enforce uniqueness easily.

export const SubmissionService = {

    /**
     * Submits an assignment attempt.
     * Enforces single submission per assignment (via Doc ID).
     */
    /**
     * Submits an assignment attempt.
     * Enforces single submission per assignment (via Doc ID) using a Transaction.
     */
    submitAssignment: async (submissionData) => {
        try {
            const {
                assignmentId,
                studentId,
                classroomId,
                answers, // { qId: optionIndex }
                textResponse,
                attachments,
                studentName
            } = submissionData;

            if (!assignmentId || !studentId) throw new Error("Missing ID fields");

            const submissionId = `${assignmentId}_${studentId}`;
            const docRef = doc(db, SUBMISSIONS_COLLECTION, submissionId);

            await runTransaction(db, async (transaction) => {
                const existingDoc = await transaction.get(docRef);
                if (existingDoc.exists()) {
                    throw new Error("You have already submitted this assignment.");
                }

                const data = {
                    assignmentId,
                    studentId,
                    classroomId,
                    studentName,
                    submittedAt: serverTimestamp(),
                    status: 'SUBMITTED',
                    score: null,
                    feedback: null,
                    // Handle variable payloads (MCQ vs Written)
                    ...(answers && { answers }),
                    ...(textResponse && { textResponse }),
                    ...(attachments && { attachments })
                };

                transaction.set(docRef, data);
            });

            console.log("Submission saved via Transaction:", submissionId);
            return submissionId;

        } catch (error) {
            console.error("Error submitting assignment:", error);
            throw error;
        }
    },

    /**
     * Checks if a student has submitted an assignment.
     */
    getStudentSubmission: async (assignmentId, studentId) => {
        try {
            const submissionId = `${assignmentId}_${studentId}`;
            const docRef = doc(db, SUBMISSIONS_COLLECTION, submissionId);
            const snapshot = await getDoc(docRef);

            if (snapshot.exists()) {
                return { id: snapshot.id, ...snapshot.data() };
            }
            return null;
        } catch (error) {
            console.error("Error checking submission:", error);
            // Don't throw, just return null to indicate check failed or no sub
            return null;
        }
    },

    /**
     * Gets all submissions for a specific assignment (Teacher View).
     */
    getAssignmentSubmissions: async (assignmentId) => {
        try {
            const q = query(
                collection(db, SUBMISSIONS_COLLECTION),
                where("assignmentId", "==", assignmentId)
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error("Error fetching submissions:", error);
            throw error;
        }
    },

    /**
     * Gets all submissions by a specific student for a specific classroom.
     */
    getUserClassroomSubmissions: async (classroomId, studentId) => {
        try {
            const q = query(
                collection(db, SUBMISSIONS_COLLECTION),
                where("classroomId", "==", classroomId),
                where("studentId", "==", studentId)
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error("Error fetching user classroom submissions:", error);
            return [];
        }
    },

    /**
     * Updates a submission with grade and feedback (Teacher Action).
     */
    gradeSubmission: async (submissionId, gradeData) => {
        const { score, feedback } = gradeData;
        const docRef = doc(db, SUBMISSIONS_COLLECTION, submissionId);
        await updateDoc(docRef, {
            score: Number(score),
            feedback,
            status: 'GRADED',
            gradedAt: serverTimestamp()
        });
    }
};
