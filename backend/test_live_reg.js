const axios = require('axios');

async function testLiveRegistration() {
    const userData = {
        name: "Live Test User",
        phone: "9822222222",
        email: "live@test.com",
        password: "password123",
        address: "Kathmandu, Nepal",
        role: "farmer"
    };

    try {
        console.log("Sending registration request to http://localhost:5000/api/auth/register...");
        const res = await axios.post('http://localhost:5000/api/auth/register', userData);
        console.log("Response Status:", res.status);
        console.log("Response Data:", res.data);
    } catch (err) {
        console.error("Request failed!");
        if (err.response) {
            console.error("Status:", err.response.status);
            console.error("Data:", err.response.data);
        } else {
            console.error("Error Message:", err.message);
        }
    }
}

testLiveRegistration();
