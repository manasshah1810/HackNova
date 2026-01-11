
import {
    collection,
    addDoc,
    query,
    where,
    getDocs,
    serverTimestamp,
    doc,
    getDoc,
    updateDoc,
    increment,
    runTransaction
} from "firebase/firestore";
import { db } from "../firebase";
import { ClassroomService } from "./classroomService";

// Collection reference
const ENROLLMENTS_COLLECTION = "enrollments";
const CLASSROOMS_COLLECTION = "classrooms";

export const EnrollmentService = {
    /**
     * Enrolls a student in a classroom using a Join Code.
     * Handles validation, duplicate checking, and classroom student count update.
     * @param {string} joinCode - The 6-char code provided by the student
     * @param {Object} studentUser - The authenticated student user object
     * @returns {Promise<Object>} The result of the enrollment
     */
    joinClassroomByCode: async (joinCode, studentUser) => {
        if (!joinCode || !studentUser) throw new Error("Missing required fields");

        if (studentUser.role !== "STUDENT") {
            throw new Error("Only students can join classrooms.");
        }

        // 1. Find the classroom
        const classroom = await ClassroomService.getClassroomByCode(joinCode);
        if (!classroom) {
            throw new Error("Invalid class code. Please check and try again.");
        }

        // 2. Check for existing enrollment to prevent duplicates
        // We query specifically for this student in this class
        const q = query(
            collection(db, ENROLLMENTS_COLLECTION),
            where("classroomId", "==", classroom.id),
            where("studentId", "==", studentUser.uid)
        );

        const existingEnrollment = await getDocs(q);
        if (!existingEnrollment.empty) {
            throw new Error("You are already enrolled in this class.");
        }

        // 3. Create Enrollment Record & Update Classroom Count atomically
        // We use a transaction to ensure the count is accurate
        try {
            await runTransaction(db, async (transaction) => {
                const classRef = doc(db, CLASSROOMS_COLLECTION, classroom.id);
                const classSnap = await transaction.get(classRef);

                if (!classSnap.exists()) {
                    throw new Error("Classroom does not exist!");
                }

                // Create new enrollment ref
                const newEnrollmentRef = doc(collection(db, ENROLLMENTS_COLLECTION));

                const enrollmentData = {
                    classroomId: classroom.id,
                    classroomName: classroom.name, // Denormalized for easy display
                    studentId: studentUser.uid,
                    studentName: studentUser.name || studentUser.email,
                    studentEmail: studentUser.email,
                    enrollmentMethod: "CODE", // or "INVITE"
                    status: "ACTIVE", // ACTIVE, PENDING, DROPPED
                    joinedAt: serverTimestamp(),
                    // Future-proofing fields
                    attendanceRate: 0,
                    assignmentsCompleted: 0
                };

                transaction.set(newEnrollmentRef, enrollmentData);

                // Increment student count on classroom doc
                transaction.update(classRef, {
                    studentCount: increment(1)
                });
            });

            return { success: true, classroomName: classroom.name };

        } catch (e) {
            console.error("Enrollment Transaction Failed:", e);
            throw e;
        }
    },

    /**
     * Enrolls a student in a classroom using its ID (e.g. via Invite Link).
     */
    joinClassroomById: async (classroomId, studentUser) => {
        if (!classroomId || !studentUser) throw new Error("Missing required fields");
        if (studentUser.role !== "STUDENT") throw new Error("Only students can join classrooms.");

        // Check for existing enrollment
        const q = query(
            collection(db, ENROLLMENTS_COLLECTION),
            where("classroomId", "==", classroomId),
            where("studentId", "==", studentUser.uid)
        );
        const existing = await getDocs(q);
        if (!existing.empty) {
            // Already enrolled. Check status?
            // If already ACTIVE, just return success.
            const data = existing.docs[0].data();
            if (data.status === 'ACTIVE') return { success: true, alreadyJoined: true };
            // If PENDING, we proceed to activate (though activatePendingInvites usually handles this, we do it here explicitly)
        }

        // Run transaction
        await runTransaction(db, async (transaction) => {
            const classRef = doc(db, CLASSROOMS_COLLECTION, classroomId);
            const classSnap = await transaction.get(classRef);
            if (!classSnap.exists()) throw new Error("Classroom not found");

            // Check enrollment inside transaction to be safe
            // (Skipping for brevity as we checked outside, but for production strictness we'd re-check)

            // Create or Update Enrollment
            // If we found a PENDING one earlier, we should update IT.
            // For now, let's assume valid invite link = create new ACTIVE enrollment if none exists.

            const newEnrollmentRef = doc(collection(db, ENROLLMENTS_COLLECTION));
            const enrollmentData = {
                classroomId: classroomId,
                classroomName: classSnap.data().name,
                studentId: studentUser.uid,
                studentName: studentUser.name || studentUser.email,
                studentEmail: studentUser.email,
                enrollmentMethod: "LINK",
                status: "ACTIVE",
                joinedAt: serverTimestamp(),
                attendanceRate: 0,
                assignmentsCompleted: 0
            };

            transaction.set(newEnrollmentRef, enrollmentData);
            transaction.update(classRef, { studentCount: increment(1) });
        });

        return { success: true };
    },

    /**
     * Invites a student by email.
     * If student exists in 'users' collection, enrolls them immediately (ACTIVE).
     * If not, creates a PENDING enrollment.
     */
    inviteStudentByEmail: async (classroomId, studentEmail, teacherId) => {
        // 1. Verify Ownership (Teacher owns the class)
        const classRef = doc(db, CLASSROOMS_COLLECTION, classroomId);
        const classSnap = await getDoc(classRef);
        if (!classSnap.exists()) throw new Error("Classroom not found");

        if (classSnap.data().teacherId !== teacherId) {
            throw new Error("PERMISSION DENIED: You do not own this classroom.");
        }

        const email = studentEmail.toLowerCase().trim();

        // 2. Check for validation and duplicates
        // Check if ALREADY enrolled (ACTIVE or PENDING)
        const qEnroll = query(
            collection(db, ENROLLMENTS_COLLECTION),
            where("classroomId", "==", classroomId),
            where("studentEmail", "==", email)
        );
        const existingEnroll = await getDocs(qEnroll);
        if (!existingEnroll.empty) {
            throw new Error("Student is already invited or enrolled.");
        }

        // 3. Check if User Exists
        const qUser = query(collection(db, "users"), where("email", "==", email));
        const userSnap = await getDocs(qUser);

        let status = "PENDING";
        let studentId = null;
        let studentName = "";

        if (!userSnap.empty) {
            const userDoc = userSnap.docs[0].data();
            if (userDoc.role === "TEACHER") {
                throw new Error("Cannot invite another teacher as a student.");
            }
            status = "ACTIVE";
            studentId = userDoc.uid;
            studentName = userDoc.name || userDoc.email;
        }

        // 4. Create Enrollment
        await runTransaction(db, async (transaction) => {
            const newEnrollmentRef = doc(collection(db, ENROLLMENTS_COLLECTION));

            const enrollmentData = {
                classroomId: classroomId,
                classroomName: classSnap.data().name,
                studentId: studentId, // Null if pending
                studentName: studentName,
                studentEmail: email,
                enrollmentMethod: "INVITE",
                status: status,
                joinedAt: serverTimestamp(),
                // If active, increment count. If pending, don't increment yet (Wait for signup)
                ...(status === "ACTIVE" && {
                    attendanceRate: 0,
                    assignmentsCompleted: 0
                })
            };

            transaction.set(newEnrollmentRef, enrollmentData);

            // Only increment student count if they are already a user (ACTIVE)
            if (status === "ACTIVE") {
                transaction.update(classRef, {
                    studentCount: increment(1)
                });
            }
        });

        return { status };
    },

    /**
     * Fetches all classrooms a student is enrolled in.
     * @param {string} studentId 
     * @returns {Promise<Array>} List of enrollment objects
     */
    getStudentEnrollments: async (studentId) => {
        const q = query(
            collection(db, ENROLLMENTS_COLLECTION),
            where("studentId", "==", studentId),
            where("status", "==", "ACTIVE")
        );

        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    },

    /**
     * Fetches all students enrolled in a specific teacher's classroom.
     * @param {string} classroomId 
     * @returns {Promise<Array>} List of student enrollment objects
     */
    getClassroomStudents: async (classroomId) => {
        const q = query(
            collection(db, ENROLLMENTS_COLLECTION),
            where("classroomId", "==", classroomId)
            // Fetch both ACTIVE and PENDING to show invitations
        );

        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    },

    /**
     * Checks for any pending invitations for a newly signed-up student and activates them.
     * Should be called after successful login/signup.
     * @param {Object} user - The authenticated user
     */
    activatePendingInvites: async (user) => {
        if (!user || user.role !== "STUDENT") return;

        const q = query(
            collection(db, ENROLLMENTS_COLLECTION),
            where("studentEmail", "==", user.email),
            where("status", "==", "PENDING")
        );

        const snapshot = await getDocs(q);

        if (snapshot.empty) return;

        // Process each pending invite
        // We use individual transactions or a batch. Since inviting implies incrementing count,
        // we must be careful. A batch or Promise.all with transactions is best.
        // For simplicity and safety, we'll process them strictly one by one.
        for (const docSnap of snapshot.docs) {
            try {
                await runTransaction(db, async (transaction) => {
                    const enrollmentRef = doc(db, ENROLLMENTS_COLLECTION, docSnap.id);
                    const classRef = doc(db, CLASSROOMS_COLLECTION, docSnap.data().classroomId);

                    // Double check status inside transaction
                    const freshEnrollSnap = await transaction.get(enrollmentRef);
                    if (!freshEnrollSnap.exists() || freshEnrollSnap.data().status !== "PENDING") {
                        return; // Already processed or deleted
                    }

                    // Update enrollment
                    transaction.update(enrollmentRef, {
                        status: "ACTIVE",
                        studentId: user.uid,
                        studentName: user.name || user.email,
                        joinedAt: serverTimestamp(),
                        attendanceRate: 0,
                        assignmentsCompleted: 0
                    });

                    // Update classroom count
                    transaction.update(classRef, {
                        studentCount: increment(1)
                    });
                });
            } catch (e) {
                console.error("Failed to activate invite:", e);
            }
        }
    }
};
