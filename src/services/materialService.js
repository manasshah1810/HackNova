
import {
    collection,
    addDoc,
    query,
    where,
    getDocs,
    serverTimestamp,
    doc,
    deleteDoc,
    updateDoc
} from "firebase/firestore";
import { db } from "../firebase";
import { ProcessingService } from "./processingService";
import { CloudinaryService } from "./cloudinaryService";
import { NotificationService } from "./notificationService";

const MATERIALS_COLLECTION = "materials";

/**
 * Data Model for Study Material:
 * ...
 */

export const MaterialService = {
    /**
     * Uploads a file, creates record, and triggers processing.
     */
    uploadMaterial: async (metadata, file) => {
        if (!file || !metadata.classroomId) throw new Error("Missing file or classroom ID");

        // 1. Upload to Cloudinary
        let cloudData;
        try {
            cloudData = await CloudinaryService.uploadFile(file);
        } catch (e) {
            console.error("Cloudinary upload failed:", e);
            throw new Error("Failed to upload file to storage.");
        }

        // 2. Determine File Type
        let fileType = "OTHER";
        if (file.type.includes("pdf")) fileType = "PDF";
        else if (file.type.includes("presentation") || file.name.endsWith(".ppt") || file.name.endsWith(".pptx")) fileType = "PPT";
        else if (file.type.includes("audio")) fileType = "AUDIO";

        // 3. Create Firestore Record
        const docData = {
            ...metadata,
            fileName: file.name,
            fileType,
            driveFileId: cloudData.id,        // Stores public_id
            driveViewLink: cloudData.viewLink, // Stores Secure URL
            driveDownloadLink: cloudData.downloadLink,
            createdAt: serverTimestamp(),
            processingStatus: {
                textExtracted: false,
                audioGenerated: false,
                chatReady: false
            }
        };

        const docRef = await addDoc(collection(db, MATERIALS_COLLECTION), docData);

        // 4. Trigger Auto-Processing (Accessibility)
        // We run this async so the specific processing logic happens. 
        // Note: Since this is client-side, purely 'fire-and-forget' risks termination if tab closes.
        // Ideally, we'd use a service worker or backend. 
        // For Hackathon demo: We will start it and let the console log it. 
        // The ClassroomPage will update when Firestore updates.
        ProcessingService.processFile(docRef.id, file, fileType, docData.classroomName).catch(err => {
            console.error("Background Processing Error:", err);
        });

        // 5. Trigger Notifications (Async)
        NotificationService.createUploadNotifications(
            metadata.classroomId,
            metadata.classroomName || "Classroom",
            metadata.title,
            docRef.id
        ).catch(err => console.error("Notification Error:", err));

        return {
            id: docRef.id,
            ...docData
        };
    },

    /**
     * Fetches all materials for a specific classroom.
     */
    getClassroomMaterials: async (classroomId) => {
        const q = query(
            collection(db, MATERIALS_COLLECTION),
            where("classroomId", "==", classroomId)
        );

        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    },

    /**
     * Delete material (both Firestore and Drive - logically)
     */
    deleteMaterial: async (materialId) => {
        // In a real app we would delete from Drive too.
        // For now, just remove metadata access.
        await deleteDoc(doc(db, MATERIALS_COLLECTION, materialId));
    }
};
