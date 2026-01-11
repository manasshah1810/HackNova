
import {
    collection,
    addDoc,
    query,
    where,
    getDocs,
    serverTimestamp,
    doc,
    updateDoc,
    writeBatch
} from "firebase/firestore";
import { db } from "../firebase";
import { EnrollmentService } from "./enrollmentService";

const NOTIFICATIONS_COLLECTION = "notifications";

export const NotificationService = {
    /**
     * Creates notifications for all students in a classroom about a new upload.
     * @param {string} classroomId 
     * @param {string} classroomName 
     * @param {string} materialTitle 
     * @param {string} materialId 
     */
    createUploadNotifications: async (classroomId, classroomName, materialTitle, materialId) => {
        try {
            // 1. Get all students enrolled in this classroom
            const enrollments = await EnrollmentService.getClassroomStudents(classroomId);

            // Filter only ACTIVE students
            const activeStudents = enrollments.filter(e => e.status === 'ACTIVE' && e.studentId);

            if (activeStudents.length === 0) return;

            // 2. Batch create notifications
            const batch = writeBatch(db);

            activeStudents.forEach(enrollment => {
                const docRef = doc(collection(db, NOTIFICATIONS_COLLECTION));
                batch.set(docRef, {
                    userId: enrollment.studentId,
                    type: 'MATERIAL_UPLOAD',
                    classroomId,
                    classroomName,
                    materialTitle,
                    materialId,
                    message: `A new study material has been uploaded in ${classroomName}: ${materialTitle}`,
                    read: false,
                    createdAt: serverTimestamp()
                });
            });

            await batch.commit();
            console.log(`Notifications sent to ${activeStudents.length} students.`);

        } catch (error) {
            console.error("Failed to send notifications:", error);
        }
    },

    /**
     * Fetches unread notifications for a user.
     * @param {string} userId 
     */
    getUnreadNotifications: async (userId) => {
        const q = query(
            collection(db, NOTIFICATIONS_COLLECTION),
            where("userId", "==", userId),
            where("read", "==", false)
        );
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    },

    /**
     * Marks a notification as read.
     * @param {string} notificationId 
     */
    markAsRead: async (notificationId) => {
        const docRef = doc(db, NOTIFICATIONS_COLLECTION, notificationId);
        await updateDoc(docRef, { read: true });
    },

    /**
     * Subscribe to notifications (listener helper)
     * Note: In React, we usually use onSnapshot directly in the component, 
     * but we can define the query here.
     */
    getUserNotificationQuery: (userId) => {
        return query(
            collection(db, NOTIFICATIONS_COLLECTION),
            where("userId", "==", userId),
            where("read", "==", false)
        );
    }
};
