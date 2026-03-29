const axios = require('axios');

async function testMarketAPI() {
    try {
        console.log("Sending request to http://localhost:5000/api/market/today...");
        const res = await axios.get('http://localhost:5000/api/market/today');
        console.log("Response Status:", res.status);
        console.log("Response Data:", JSON.stringify(res.data, null, 2));
        console.log("Success! Market API is working.");
    } catch (err) {
        console.error("Market API request failed!");
        if (err.response) {
            console.error("Status:", err.response.status);
            console.error("Data:", JSON.stringify(err.response.data, null, 2));
        } else {
            console.error("Error Details:", err);
        }
    }
}

testMarketAPI();
