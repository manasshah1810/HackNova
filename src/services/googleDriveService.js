
// This service handles interactions with the Google Drive API.
// For a hackathon, we might store a long-lived Access Token or use a simple Service Account flow if backend existed.
// Here we assume we have an accessToken available via Environment Variable for the "Central Account"
// OR we guide the user to provide it.

const GOOGLE_DRIVE_UPLOAD_ENDPOINT = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
const GOOGLE_DRIVE_API_ENDPOINT = 'https://www.googleapis.com/drive/v3/files';

// NOTE: In a real production app, you should NEVER expose Service Account keys on the client.
// You would use a Firebase Cloud Function to handle the upload.
// For this Hackathon implementation, we will use a configured Access Token in .env
// Name: VITE_GOOGLE_DRIVE_ACCESS_TOKEN

export const GoogleDriveService = {
    /**
     * Uploads a file to the central Google Drive.
     * @param {File} file - The browser File object
     * @param {string} folderId - Optional folder ID to place the file in
     * @returns {Promise<Object>} - { fileId, webViewLink, webContentLink }
     */
    uploadFile: async (file, folderId = null) => {
        const accessToken = import.meta.env.VITE_GOOGLE_DRIVE_ACCESS_TOKEN;

        if (!accessToken) {
            throw new Error("Missing Google Drive Access Token. Set VITE_GOOGLE_DRIVE_ACCESS_TOKEN in .env");
        }

        const metadata = {
            name: file.name,
            mimeType: file.type,
            parents: folderId ? [folderId] : [] // If folderId is provided, upload there.
        };

        const formData = new FormData();
        // 1. Metadata part
        formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
        // 2. File media part
        formData.append('file', file);

        try {
            const response = await fetch(GOOGLE_DRIVE_UPLOAD_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                },
                body: formData
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(`Drive Upload Failed: ${err.error?.message || response.statusText}`);
            }

            const data = await response.json();
            const fileId = data.id;

            // Fetch shareable links immediately (need extra request usually or fields param)
            // Let's do a quick get to ensure we have the links
            return await GoogleDriveService.getFileMetadata(fileId);

        } catch (error) {
            console.error("Google Drive Upload Error:", error);
            throw error;
        }
    },

    /**
     * Gets file metadata including links.
     * @param {string} fileId 
     */
    getFileMetadata: async (fileId) => {
        const accessToken = import.meta.env.VITE_GOOGLE_DRIVE_ACCESS_TOKEN;
        // We need 'fields' to get webViewLink
        const url = `${GOOGLE_DRIVE_API_ENDPOINT}/${fileId}?fields=id,name,webViewLink,webContentLink,mimeType`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });

        if (!response.ok) throw new Error("Failed to fetch file metadata");
        return await response.json();
    },

    /**
     * Search for a folder by name.
     * @param {string} folderName 
     * @returns {Promise<string|null>} folderId or null
     */
    searchFolder: async (folderName) => {
        const accessToken = import.meta.env.VITE_GOOGLE_DRIVE_ACCESS_TOKEN;
        // Query: check in trash too? No, only active.
        const q = `mimeType='application/vnd.google-apps.folder' and name='${folderName}' and trashed=false`;
        const url = `${GOOGLE_DRIVE_API_ENDPOINT}?q=${encodeURIComponent(q)}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${accessToken}` }
        });

        if (!response.ok) return null; // Ignore errors, return null
        const data = await response.json();
        if (data.files && data.files.length > 0) {
            return data.files[0].id;
        }
        return null;
    },

    /**
     * Create a new folder.
     * @param {string} folderName 
     * @returns {Promise<string>} folderId
     */
    createFolder: async (folderName) => {
        const accessToken = import.meta.env.VITE_GOOGLE_DRIVE_ACCESS_TOKEN;
        const metadata = {
            name: folderName,
            mimeType: 'application/vnd.google-apps.folder'
        };

        const response = await fetch(GOOGLE_DRIVE_API_ENDPOINT, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(metadata)
        });

        if (!response.ok) throw new Error("Failed to create folder");
        const data = await response.json();
        return data.id;
    },

    /**
     * Finds or creates a folder by name.
     */
    findOrCreateFolder: async (folderName) => {
        try {
            const existingId = await GoogleDriveService.searchFolder(folderName);
            if (existingId) return existingId;
            return await GoogleDriveService.createFolder(folderName);
        } catch (e) {
            console.error("Folder op failed:", e);
            return null; // Fallback to root if fails
        }
    }
};
