const axios = require('axios');

class SMSService {
    static async sendSMS(phoneNumber, message) {
        const provider = (process.env.SMS_PROVIDER || 'sparrow').toLowerCase();

        if (provider !== 'sparrow') {
            throw new Error(`Unsupported SMS_PROVIDER: ${provider}`);
        }

        const token = process.env.SPARROW_TOKEN;
        const from = process.env.SPARROW_FROM;
        const baseUrl = process.env.SPARROW_BASE_URL || 'https://api.sparrowsms.com';

        if (!token || !from) {
            throw new Error('SMS provider not configured (SPARROW_TOKEN and SPARROW_FROM required)');
        }

        const url = `${baseUrl.replace(/\/$/, '')}/v2/sms/`;
        const body = new URLSearchParams({
            token: token,
            from: from,
            to: String(phoneNumber),
            text: String(message),
        });

        const response = await axios.post(url, body.toString(), {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            timeout: 15000,
        });

        return {
            success: true,
            provider: 'sparrow',
            messageId: response.data?.response_code || response.data?.message_id || null,
            raw: response.data,
        };
    }
}

module.exports = SMSService;
