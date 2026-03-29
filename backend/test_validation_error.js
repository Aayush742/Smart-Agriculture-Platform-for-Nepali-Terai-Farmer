const axios = require('axios');

async function testValidationError() {
    const invalidUserData = {
        name: "", // Invalid: empty
        phone: "123", // Invalid: too short
        email: "not-an-email", // Invalid
        password: "123", // Invalid: too short
        address: "", // Invalid
        role: "invalid-role" // Invalid
    };

    try {
        console.log("Sending invalid registration request to http://localhost:5000/api/auth/register...");
        const res = await axios.post('http://localhost:5000/api/auth/register', invalidUserData);
        console.log("Response Status:", res.status);
    } catch (err) {
        console.error("Successfully caught expected validation error!");
        if (err.response) {
            console.error("Status:", err.response.status);
            console.error("Data:", JSON.stringify(err.response.data, null, 2));

            // Verify structure
            const errors = err.response.data.errors;
            if (Array.isArray(errors) && errors.length > 0) {
                console.log("Validation errors are present. Fields found:");
                errors.forEach(e => console.log(`- ${e.field}: ${e.message}`));
            } else {
                console.error("Error: Response does not contain an array of validation errors.");
            }
        } else {
            console.error("Error Message:", err.message);
        }
    }
}

testValidationError();
