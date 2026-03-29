const axios = require('axios');

const API_URL = 'http://localhost:5000/api';
let adminToken = '';
let testUserId = null;

async function setup() {
    // Login as admin
    const loginRes = await axios.post(`${API_URL}/auth/login`, {
        phoneOrEmail: '9812345678', // Ayush Rai (Admin)
        password: 'password123'
    });
    adminToken = loginRes.data.token;
    console.log('Admin logged in');
}

async function testRoleUpdate() {
    // Get users to find a test user (not the current admin)
    const usersRes = await axios.get(`${API_URL}/admin/users`, {
        headers: { Authorization: `Bearer ${adminToken}` }
    });
    const testUser = usersRes.data.find(u => u.phone !== '9823456789');
    if (!testUser) {
        console.log('No test user found');
        return;
    }
    testUserId = testUser.id;
    const oldRole = testUser.role;
    const newRole = oldRole === 'farmer' ? 'extension_officer' : 'farmer';

    console.log(`Updating user ${testUserId} role from ${oldRole} to ${newRole}`);
    const updateRes = await axios.put(`${API_URL}/admin/users/${testUserId}/role`, { role: newRole }, {
        headers: { Authorization: `Bearer ${adminToken}` }
    });
    console.log('Update response:', updateRes.data);
}

async function testUserDeletion() {
    if (!testUserId) return;
    console.log(`Deleting test user ${testUserId}`);
    try {
        const deleteRes = await axios.delete(`${API_URL}/admin/users/${testUserId}`, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        console.log('Delete response:', deleteRes.data);
    } catch (err) {
        console.error('Delete failed:', err.response?.data || err.message);
    }
}

async function runTests() {
    try {
        await setup();
        await testRoleUpdate();
        await testUserDeletion();
    } catch (err) {
        console.error('Test run failed:', err.response?.data || err.message);
    }
}

runTests();
