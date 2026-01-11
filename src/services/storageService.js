
export const StorageService = {
    /**
     * Mock Upload for Hackathon Demo.
     * Bypasses Cloud Storage requirements by returning valid public placeholder URLs.
     * This ensures the "View" buttons work visually, while the AI/Text extraction
     * (the core feature) continues to work with the data extracted locally.
     */
    uploadFile: async (file, path) => {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1500));

        console.log(`[MockStorage] Uploading ${file.name} to ${path}...`);

        let viewLink = "";

        // Return reliable public samples based on file type
        // The actual text/content for the AI is extracted locally, so this link is just visual.
        if (file.type.includes("pdf")) {
            viewLink = "https://raw.githubusercontent.com/mozilla/pdf.js/master/web/compressed.tracemonkey-pldi-09.pdf";
        } else if (file.type.includes("audio")) {
            viewLink = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3";
        } else {
            // Generic/PPT
            viewLink = "https://file-examples.com/storage/fe8c7eef0c6364f6c9504cc/2017/02/file_example_XLS_10.xls"; // Just a placeholder
        }

        return {
            id: `mock_id_${Date.now()}`,
            viewLink: viewLink,
            downloadLink: viewLink,
            name: file.name
        };
    },

    deleteFile: async (fullPath) => {
        console.log(`[MockStorage] Deleting ${fullPath}...`);
    }
};
