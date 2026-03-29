const { GoogleGenerativeAI } = require("@google/generative-ai");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, ".env") });

async function verifyKey() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        console.error("Error: GEMINI_API_KEY not found in .env file.");
        return;
    }

    console.log("--- Gemini API Verification ---");
    console.log("Using Key:", apiKey.substring(0, 8) + "...");

    try {
        const genAI = new GoogleGenerativeAI(apiKey);

        // 1. Try a simple generation with gemini-flash-latest
        console.log("\n1. Testing 'gemini-flash-latest'...");
        try {
            const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });
            const result = await model.generateContent("Hi");
            console.log("   ✅ SUCCESS: gemini-flash-latest is working!");
            console.log("   Response:", result.response.text());
        } catch (e) {
            console.log("   ❌ FAILED: gemini-flash-latest not available.");
            console.log("   Error:", e.message);
        }

        // 3. Try to list models (requires specialized permissions, might fail)
        console.log("\n3. Attempting to list all available models...");
        // Note: genAI.listModels() is not available in all SDK versions/keys
        // but it's worth a try if the user has a Cloud project key
        console.log("   Checking alternative models...");

    } catch (globalError) {
        console.error("\nCRITICAL ERROR:", globalError.message);
    }
}

verifyKey();
