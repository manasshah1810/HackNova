const MOCK_FILES = {
    // Exact filename match -> Local path in public/demo/
    "backend.pdf": "/demo/backend.pdf",
    "Bhakti.pdf": "/demo/Bhakti.pdf",
    "Features.pdf": "/demo/Features.pdf",
    "Kathan.pdf": "/demo/Kathan.pdf",
    "Manas.pdf": "/demo/Manas.pdf",
    "Meet.pdf": "/demo/Meet.pdf",
    "Tech-Stack.pdf": "/demo/Tech-Stack.pdf"
};

export const CloudinaryService = {
    /**
     * Uploads a file to Cloudinary using unsigned upload preset.
     * @param {File} file - The file to upload
     * @returns {Promise<Object>} - Contains public_url and public_id
     */
    uploadFile: async (file) => {
        // --- 1. MOCK / DEMO MODE CHECK ---
        if (MOCK_FILES[file.name]) {
            console.log(`[MOCK UPLOAD] Bypassing Cloudinary for ${file.name}`);
            // Simulate network delay for realism
            await new Promise(resolve => setTimeout(resolve, 1500));

            return {
                id: `mock_${Date.now()}`,
                viewLink: MOCK_FILES[file.name], // Local URL
                downloadLink: MOCK_FILES[file.name],
                name: file.name,
                isMock: true
            };
        }

        const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
        const apiKey = import.meta.env.VITE_CLOUDINARY_API_KEY;
        const apiSecret = import.meta.env.VITE_CLOUDINARY_API_SECRET;

        if (!cloudName || !apiKey || !apiSecret) {
            console.error("Missing Cloudinary Config");
            throw new Error("Cloudinary configuration is missing in .env");
        }

        const timestamp = Math.round((new Date()).getTime() / 1000);
        // Signature generation: timestamp=12345... + secret
        const stringToSign = `timestamp=${timestamp}${apiSecret}`;
        const signature = await sha1(stringToSign);

        const formData = new FormData();
        formData.append("file", file);
        formData.append("api_key", apiKey);
        formData.append("timestamp", timestamp);
        formData.append("signature", signature);

        try {
            const resourceType = getResourceType(file);
            console.log(`Uploading ${file.name} as ${resourceType}`);

            const response = await fetch(
                `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
                {
                    method: "POST",
                    body: formData
                }
            );

            if (!response.ok) {
                const err = await response.json();
                console.error("Cloudinary Upload Error:", err);
                throw new Error(`Upload Failed: ${err.error?.message || "Check console"}`);
            }

            const data = await response.json();
            return {
                id: data.public_id,
                viewLink: data.secure_url,
                downloadLink: data.secure_url,
                name: data.original_filename
            };
        } catch (error) {
            console.error("Upload error:", error);
            throw error;
        }
    }
};

async function sha1(str) {
    const enc = new TextEncoder();
    const hash = await crypto.subtle.digest('SHA-1', enc.encode(str));
    return Array.from(new Uint8Array(hash))
        .map(v => v.toString(16).padStart(2, '0'))
        .join('');
}

function getResourceType(file) {
    const name = file.name.toLowerCase();
    const type = file.type.toLowerCase();

    // Documents (PDF, PPT, DOC) -> 'raw' is usually best to prevent conversion issues
    if (type.includes("pdf") || name.endsWith(".pdf") ||
        type.includes("powerpoint") || type.includes("presentation") ||
        name.endsWith(".ppt") || name.endsWith(".pptx") ||
        name.endsWith(".doc") || name.endsWith(".docx")) {
        return "raw";
    }

    // Media
    if (type.startsWith("video/") || type.startsWith("audio/")) return "video";
    if (type.startsWith("image/")) return "image";

    // Fallback
    return "auto";
}


