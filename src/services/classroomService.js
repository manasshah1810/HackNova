
import {
    collection,
    addDoc,
    query,
    where,
    getDocs,
    serverTimestamp,
    doc,
    getDoc
} from "firebase/firestore";
import { db } from "../firebase";

// Collection reference
const CLASSROOMS_COLLECTION = "classrooms";

/**
 * Generates a short, random alphanumeric code for classroom joining.
 * Example of generated code: "XY7A-2B"
 */
function generateJoinCode() {
    const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let result = "";
    for (let i = 0; i < 6; i++) {
        result += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return result; // Simple 6-char code like "A7B2X9"
}

export const ClassroomService = {
    /**
     * Creates a new classroom.
     * @param {Object} classData - { name, subject, description }
     * @param {Object} user - Authenticated user object with role and uid
     * @returns {Promise<Object>} Created classroom object with ID
     */
    createClassroom: async ({ name, subject, description = "" }, user) => {
        if (!name || !subject || !user) throw new Error("Missing required fields");

        // 1. Strict Role Check
        if (user.role !== "TEACHER") {
            throw new Error("PERMISSION DENIED: Only teachers are allowed to create classrooms.");
        }

        // 2. Guaranteed Unique Join Code Generation
        let joinCode = "";
        let isUnique = false;

        // Safety mechanism: Try up to 5 times to generate a unique code. 
        // In practice, conflicts are rare with 36^6 possibilities (2B+ combinations).
        let attempts = 0;
        while (!isUnique && attempts < 5) {
            joinCode = generateJoinCode();
            const q = query(
                collection(db, CLASSROOMS_COLLECTION),
                where("joinCode", "==", joinCode)
            );
            const snapshot = await getDocs(q);
            if (snapshot.empty) {
                isUnique = true;
            }
            attempts++;
        }

        if (!isUnique) {
            throw new Error("System is busy. Please try again.");
        }

        const newClassroom = {
            name,
            subject,
            description,
            teacherId: user.uid,
            teacherName: user.name || user.email,
            joinCode,
            studentCount: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            searchKeywords: [name.toLowerCase(), subject.toLowerCase()]
        };

        const docRef = await addDoc(collection(db, CLASSROOMS_COLLECTION), newClassroom);

        return {
            id: docRef.id,
            ...newClassroom
        };
    },

    async getClassroomById(id) {
        if (!id) return null;
        const docRef = doc(db, CLASSROOMS_COLLECTION, id);
        const snapshot = await getDoc(docRef);
        if (snapshot.exists()) {
            return { id: snapshot.id, ...snapshot.data() };
        }
        return null;
    },

    /**
     * Fetches all classrooms owned by a specific teacher.
     * @param {string} teacherId
     * @returns {Promise<Array>} List of classroom objects
     */
    getTeacherClassrooms: async (teacherId) => {
        const q = query(
            collection(db, CLASSROOMS_COLLECTION),
            where("teacherId", "==", teacherId)
        );

        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    },

    /**
     * Finds a classroom by its Join Code.
     * Useful for students joining a class.
     * @param {string} joinCode
     * @returns {Promise<Object|null>} Classroom object or null if not found
     */
    getClassroomByCode: async (joinCode) => {
        // Basic normalization
        const code = joinCode.trim().toUpperCase();

        const q = query(
            collection(db, CLASSROOMS_COLLECTION),
            where("joinCode", "==", code)
        );

        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) return null;

        // Assuming codes are unique enough, return the first match
        const docSnap = querySnapshot.docs[0];
        return {
            id: docSnap.id,
            ...docSnap.data()
        };
    }
};
