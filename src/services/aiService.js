// OpenRouter API setup
const API_KEY = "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";

export const AIService = {
    /**
     * Asks a question about a specific document.
     * @param {string} contextText - The extracted text from the study material.
     * @param {string} query - The student's question.
     * @param {Array} chatHistory - Previous messages for context (optional).
     */
    askDocument: async (contextText, query, chatHistory = []) => {
        if (!API_KEY) {
            console.warn("OpenRouter API Key missing. Returning mock response.");
            return AIService.mockResponse(query, contextText);
        }

        try {
            // Construct System Prompt + Context
            const systemPrompt = `
You are an intelligent teaching assistant for a classroom.
Your goal is to help a student understand the following study material.
Answer the question strictly based on the Context provided below. 
If the answer is not in the context, say "I cannot find that information via specific reasoning."
Keep answers concise, encouraging, and accessible.

Context:
${contextText ? contextText.substring(0, 30000) : "No context provided."}
`;

            // Build Message History
            const messages = [
                { role: "system", content: systemPrompt }
            ];

            // Append History
            chatHistory.forEach(msg => {
                messages.push({
                    role: msg.role === 'ai' ? 'assistant' : 'user',
                    content: msg.text
                });
            });

            // Append Current Query
            messages.push({ role: "user", content: query });

            console.log("Sending request to OpenRouter (xiaomi/mimo-v2-flash:free)...");

            const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${API_KEY}`,
                    "Content-Type": "application/json",
                    "HTTP-Referer": "https://hacknova.com", // Required for Free Tier
                    "X-Title": "HackNova App"
                },
                body: JSON.stringify({
                    model: "xiaomi/mimo-v2-flash:free",
                    messages: messages,
                    reasoning: { enabled: true }
                })
            });

            if (!response.ok) {
                const errData = await response.json();
                console.error("OpenRouter API Error:", errData);
                throw new Error(`OpenRouter Error: ${errData.error?.message || response.statusText}`);
            }

            const result = await response.json();
            const answer = result.choices[0]?.message?.content;

            if (!answer) throw new Error("Empty response from AI");
            return answer;

        } catch (error) {
            console.error("AI Request Failed (Fetch):", error);
            throw new Error("I'm having trouble connecting to my brain right now.");
        }
    },

    /**
     * Generates a Mermaid.js Mind Map from the document context.
     * @param {string} contextText 
     */
    generateMindMap: async (contextText) => {
        if (!API_KEY) {
            console.warn("OpenRouter API Key missing.");
            return `mindmap\n  root((Demo MindMap))\n    (No API Key)\n    (Please set VITE_GEMINI_API_KEY)`;
        }

        try {
            const systemPrompt = `
You are an expert at creating visual mind maps using Mermaid.js syntax.
Your goal is to summarize the following text into a hierarchical mind map.
Output ONLY the Mermaid code block (starting with 'mindmap').
Do not include markdown backticks or explanations. Just the raw mermaid code.
Ensure the syntax is valid (no special characters that break mermaid).

Example Output:
mindmap
  root((Main Topic))
    Child Topic 1
      Grandchild A
      Grandchild B
    Child Topic 2
`;

            const messages = [
                { role: "system", content: systemPrompt },
                { role: "user", content: `Create a mind map for this content:\n\n${contextText.substring(0, 15000)}` }
            ];

            console.log("Generating Mind Map via OpenRouter (xiaomi/mimo-v2-flash:free)...");

            const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${API_KEY}`,
                    "Content-Type": "application/json",
                    "HTTP-Referer": "https://hacknova.com",
                    "X-Title": "HackNova App"
                },
                body: JSON.stringify({
                    model: "xiaomi/mimo-v2-flash:free",
                    messages: messages,
                    reasoning: { enabled: true }
                })
            });

            if (!response.ok) {
                throw new Error(`OpenRouter Error: ${response.statusText}`);
            }

            const result = await response.json();
            let code = result.choices[0]?.message?.content || "";

            // Cleanup: Remove markdown code blocks if present
            code = code.replace(/```mermaid/g, "").replace(/```/g, "").trim();
            if (!code.startsWith("mindmap")) {
                code = "mindmap\n  root((Error))\n    (Invalid AI Output)\n    (" + code.substring(0, 20) + "...)";
            }
            return code;

        } catch (error) {
            console.error("Mind Map Gen Failed:", error);
            throw new Error("Failed to generate mind map.");
        }
    },

    /**
     * Fallback if no API key is set
     */
    mockResponse: (query, context) => {
        return new Promise(resolve => {
            setTimeout(() => {
                const keywords = query.toLowerCase().split(' ');
                if (context && keywords.some(k => context.toLowerCase().includes(k))) {
                    resolve(`[MOCK] Based on the document, I found info about ${keywords[0]}.`);
                } else {
                    resolve("[MOCK] I'm just a demo bot right now.");
                }
            }, 1000);
        });
    }
};
