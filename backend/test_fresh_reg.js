const axios = require('axios');

async function testFreshRegistration() {
    const randomPhone = Math.floor(1000000000 + Math.random() * 9000000000).toString();
    const userData = {
        name: "Transactional Test User",
        phone: randomPhone,
        email: `test_${randomPhone}@example.com`,
        password: "password123",
        address: "Test Address, Nepal",
        role: "farmer"
    };

    try {
        console.log(`Sending registration request with phone: ${randomPhone}...`);
        const res = await axios.post('http://localhost:5000/api/auth/register', userData);
        console.log("Response Status:", res.status);
        console.log("Response Data:", JSON.stringify(res.data, null, 2));
        console.log("Success! Transactional registration worked.");
    } catch (err) {
        console.error("Registration failed!");
        if (err.response) {
            console.error("Status:", err.response.status);
            console.error("Data:", err.response.data);
        } else {
            console.error("Error Message:", err.message);
        }
    }
}

testFreshRegistration();
