const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');

// Read configuration from environment variables
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
// AI Studio keys already have Gemini enabled; using latest Flash alias prevents version mismatch
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";

if (!GEMINI_API_KEY) {
    console.warn('[GeminiService] Warning: GEMINI_API_KEY is not set in environment.');
}

// SDK Initialization
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

/**
 * Converts a local file path to a base64 string for Gemini API.
 * Uses exact Buffer conversion for memory efficiency.
 */
function fileToGenerativePart(path, mimeType) {
    return {
        inlineData: {
            data: Buffer.from(fs.readFileSync(path)).toString('base64'),
            mimeType,
        },
    };
}

/**
 * Analyzes a plant leaf image using Gemini Vision.
 * Implements retry logic and timeout protection as requested.
 * @param {string} imagePath Absolute path to the image file.
 * @param {string} cropHint Optional crop name provided by the user.
 * @param {number} retries Number of retry attempts for transient failures.
 * @returns {Promise<Object>} Formatted disease analysis.
 */
function normalizeOpts(opts) {
    if (typeof opts === 'number') return { retries: opts };
    return opts && typeof opts === 'object' ? opts : {};
}

async function analyzeImage(imagePath, cropHint = '', opts = {}) {
    const options = normalizeOpts(opts);
    let retries = options.retries ?? 1;

    try {
        console.log(`[GeminiService] Analyzing image: ${imagePath} (Using Model: ${GEMINI_MODEL})`);

        // Get the model with request timeout protection (30 seconds)
        const model = genAI.getGenerativeModel(
            { model: GEMINI_MODEL },
            { timeout: 30000 } // 30 second timeout
        );

        const baseInstructions =
            options.userPrompt ||
            `Analyze this plant leaf image.
Identify the most likely crop type and disease name.`;

        const prompt = `${baseInstructions}

Return a JSON object with strictly these keys:
{
  "cropType": "name of the crop",
  "disease": "name of the disease",
  "confidence": 0-100 number,
  "explanation": "brief symptom description",
  "treatment": "step by step treatment",
  "prevention": "how to prevent this in future"
}
If a specific crop hint "${cropHint}" is provided, prioritize it. 
If the image is not a plant leaf, set disease to "Invalid Image" and confidence to 0.
Return ONLY JSON, no markdown formatting.`;

        const imagePart = fileToGenerativePart(imagePath, 'image/jpeg');

        const result = await model.generateContent([prompt, imagePart]);
        const response = await result.response;
        const text = response.text().trim();

        // Remove potential markdown code blocks if Gemini ignores "NO markdown" instruction
        const cleanJson = text.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(cleanJson);

        console.log(`[GeminiService] Detection successful: ${parsed.disease} (${parsed.confidence}%)`);

        return {
            ok: true,
            modelUsed: `${GEMINI_MODEL} (AI)`,
            ...parsed,
            // Add legacy fields for backward compatibility with frontend
            predictedCrop: parsed.cropType,
            description: parsed.explanation,
            recommendedAction: parsed.treatment,
            status: parsed.confidence > 70 ? 'confident' : (parsed.confidence > 30 ? 'warning' : 'uncertain'),
            predictionStatus: parsed.confidence > 70 ? 'confident' : (parsed.confidence > 30 ? 'warning' : 'uncertain')
        };
    } catch (error) {
        // Log detailed error if model is unsupported or other Gemini failures occur
        console.error(`[GeminiService] Error during analysis (${GEMINI_MODEL}):`, error.message);

        // Handle specific "model not found" or "unsupported model" errors with clearer logging
        if (error.message.includes('not found') || error.message.includes('404')) {
            console.error('[GeminiService] CRITICAL: The configured model might be deprecated or unauthorized for this API key.');
        }

        // Simple exponential backoff for retries
        if (retries > 0) {
            console.log(`[GeminiService] Retrying... (${retries} attempts left)`);
            await new Promise(resolve => setTimeout(resolve, 2000));
            return analyzeImage(imagePath, cropHint, { ...options, retries: retries - 1 });
        }

        return {
            ok: false,
            error: 'GEMINI_INFERENCE_FAILED',
            message: `Gemini API failed: ${error.message}`
        };
    }
}

module.exports = { analyzeImage };
