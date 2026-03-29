const DiseaseService = require('../services/diseaseService');
const fs = require('fs');
const path = require('path');
const db = require('../config/db');
const NotificationService = require('../services/notificationService');
const {
    formatDiseaseName,
    getDiseaseDetails,
    MEDIUM_CONF_WARNING_EN,
    MEDIUM_CONF_WARNING_NE,
    UNCERTAIN_SCAN_EN,
    UNCERTAIN_SCAN_NE,
    STEP1_REJECT_FALLBACK_EN,
    STEP1_REJECT_FALLBACK_NE,
} = require('../services/plantDiseaseScanService');
const geminiService = require('../services/geminiService');
const { ensurePlatformAdminTables } = require('../services/platformAdminTables');

const GEMINI_MODEL_LABEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';

async function insertScanLog(userId, status, errorCode, message, model = GEMINI_MODEL_LABEL) {
    try {
        await ensurePlatformAdminTables();
        await db.query(
            `INSERT INTO disease_scan_logs (user_id, status, error_code, message, model)
             VALUES ($1, $2, $3, $4, $5)`,
            [userId, status, errorCode, message, model]
        );
    } catch (e) {
        console.error('[diseaseController] scan log:', e.message);
    }
}

async function insertGeminiUsageRow(userId, status, tokensUsed = 0) {
    try {
        await ensurePlatformAdminTables();
        await db.query(
            `INSERT INTO api_usage (service_name, endpoint, user_id, status, tokens_used)
             VALUES ('gemini', '/api/disease/scan', $1, $2, $3)`,
            [userId, status, tokensUsed]
        );
    } catch (e) {
        console.error('[diseaseController] api_usage:', e.message);
    }
}

async function loadAiAdminSettings() {
    let userPrompt = null;
    let confidenceThreshold = 0.7;
    try {
        await ensurePlatformAdminTables();
        const s = await db.query(
            `SELECT key, value FROM system_settings WHERE key = ANY($1::text[])`,
            [['ai_system_prompt', 'ai_confidence_threshold']]
        );
        for (const row of s.rows) {
            if (row.key === 'ai_system_prompt' && row.value) userPrompt = row.value;
            if (row.key === 'ai_confidence_threshold') {
                const n = parseFloat(row.value);
                if (!Number.isNaN(n)) confidenceThreshold = n;
            }
        }
    } catch (e) {
        console.warn('[diseaseController] AI settings load skipped:', e.message);
    }
    return { userPrompt, confidenceThreshold };
}

const chooseOfficerForFarmer = async (farmerId) => {
    // Best-effort assignment:
    // 1) Match by district if farmer profile has it
    // 2) Otherwise pick the earliest-created extension officer
    const farmerProfile = await db.query(
        `SELECT location_details
         FROM farmer_profiles
         WHERE user_id = $1`,
        [farmerId]
    );
    const district = farmerProfile.rows[0]?.location_details?.district;

    if (district) {
        const byDistrict = await db.query(
            `SELECT u.id
             FROM extension_officers eo
             JOIN users u ON u.id = eo.user_id
             WHERE u.role = 'extension_officer'
               AND eo.district ILIKE $1
             ORDER BY eo.created_at ASC
             LIMIT 1`,
            [district]
        );
        if (byDistrict.rows.length > 0) return byDistrict.rows[0].id;
    }

    const anyOfficer = await db.query(
        `SELECT id
         FROM users
         WHERE role = 'extension_officer'
         ORDER BY created_at ASC
         LIMIT 1`
    );
    return anyOfficer.rows[0]?.id || null;
};

// @desc    Get disease advisory based on symptoms
// @route   POST /api/disease/advisory
// @access  Private
const getAdvisory = async (req, res, next) => {
    const { crop, symptoms } = req.body;

    if (!crop || !symptoms || !Array.isArray(symptoms)) {
        res.status(400);
        return next(new Error('Crop name and a list of symptoms are required'));
    }

    try {
        const diagnosis = DiseaseService.diagnose(crop, symptoms);

        if (diagnosis) {
            res.json({
                success: true,
                data: diagnosis
            });
        } else {
            res.json({
                success: false,
                message: 'No matching disease found for the provided symptoms. Please consult an extension officer for a more accurate diagnosis.'
            });
        }
    } catch (error) {
        next(error);
    }
};

// @desc    Escalate a disease case to extension officer
// @route   POST /api/disease/escalate
// @access  Private (Farmer)
const escalateCase = async (req, res, next) => {
    const {
        crop_id = null,
        crop = null,
        symptoms,
        diagnosis = null,
        severity = 'medium',
        image_url = null // New: store image from scan if available
    } = req.body;

    try {
        const officerId = await chooseOfficerForFarmer(req.user.id);
        if (!officerId) {
            res.status(503);
            throw new Error('No extension officer is available right now');
        }

        const diagPayload = diagnosis || (crop ? DiseaseService.diagnose(crop, symptoms) : null);

        const result = await db.query(
            `INSERT INTO disease_cases (farmer_id, crop_id, symptoms, diagnosis, severity, assigned_officer_id, image_url)
             VALUES ($1, $2, $3::jsonb, $4::jsonb, $5, $6, $7)
             RETURNING *`,
            [
                req.user.id,
                crop_id,
                JSON.stringify(symptoms || []),
                diagPayload ? JSON.stringify(diagPayload) : null,
                severity,
                officerId,
                image_url
            ]
        );

        // Notify officer (in-app; critical if high/critical)
        await NotificationService.notify({
            userId: officerId,
            type: 'disease_warning',
            content: `New escalated disease case from farmer #${req.user.id}. Severity: ${severity}.`,
            isCritical: severity === 'critical' || severity === 'high'
        });

        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
        next(error);
    }
};

// @desc    Get disease cases assigned to current officer with filtering
// @route   GET /api/disease/cases
// @access  Private (Extension Officer/Admin)
const getAssignedCases = async (req, res, next) => {
    const { crop_id, severity, status, district } = req.query;

    try {
        const isAdmin = req.user.role === 'admin';
        const params = [];
        let query = `
            SELECT dc.*,
                   fu.name AS farmer_name,
                   fu.phone AS farmer_phone,
                   fp.location_details->>'district' as district,
                   c.name AS crop_name,
                   fm.latitude,
                   fm.longitude
            FROM disease_cases dc
            JOIN users fu ON fu.id = dc.farmer_id
            LEFT JOIN farmer_profiles fp ON fp.user_id = dc.farmer_id
            LEFT JOIN farms fm ON fm.farmer_id = dc.farmer_id
            LEFT JOIN crops c ON c.id = dc.crop_id
            WHERE 1=1
        `;

        if (!isAdmin) {
            params.push(req.user.id);
            query += ` AND dc.assigned_officer_id = $${params.length}`;
        }

        if (crop_id) {
            params.push(crop_id);
            query += ` AND dc.crop_id = $${params.length}`;
        }

        if (severity) {
            params.push(severity);
            query += ` AND dc.severity = $${params.length}`;
        }

        if (status) {
            params.push(status);
            query += ` AND dc.status = $${params.length}`;
        }

        if (district) {
            params.push(`%${district}%`);
            query += ` AND fp.location_details->>'district' ILIKE $${params.length}`;
        }

        query += ` ORDER BY dc.created_at DESC`;

        const result = await db.query(query, params);
        res.json({ success: true, count: result.rows.length, data: result.rows });
    } catch (error) {
        next(error);
    }
};

// @desc    Get disease cases for the logged-in farmer
// @route   GET /api/disease/my-cases
// @access  Private (Farmer)
const getMyCases = async (req, res, next) => {
    try {
        const query = `
            SELECT dc.*, 
                   c.name as crop_name,
                   u.name as officer_name
            FROM disease_cases dc
            LEFT JOIN crops c ON c.id = dc.crop_id
            LEFT JOIN users u ON u.id = dc.assigned_officer_id
            WHERE dc.farmer_id = $1
            ORDER BY dc.created_at DESC
        `;
        const result = await db.query(query, [req.user.id]);
        res.json({ success: true, count: result.rows.length, data: result.rows });
    } catch (error) {
        next(error);
    }
};

// @desc    Resolve a disease case with expert treatment advice
// @route   PATCH /api/disease/cases/:id/resolve
// @access  Private (Extension Officer/Admin)
const resolveCase = async (req, res, next) => {
    const { id } = req.params;
    const {
        resolution_notes = null,
        treatment_plan = null,
        prevention_advice = null
    } = req.body;

    try {
        const params = [resolution_notes, treatment_plan, prevention_advice, id];
        let whereOfficer = '';
        if (req.user.role !== 'admin') {
            params.push(req.user.id);
            whereOfficer = ' AND assigned_officer_id = $5';
        }

        const result = await db.query(
            `UPDATE disease_cases
             SET status = 'resolved',
                 resolution_notes = $1,
                 treatment_plan = $2,
                 prevention_advice = $3,
                 resolved_at = NOW()
             WHERE id = $4${whereOfficer}
             RETURNING *`,
            params
        );

        if (result.rows.length === 0) {
            res.status(404);
            throw new Error('Case not found (or not assigned to you)');
        }

        const adviceBits = [treatment_plan, prevention_advice, resolution_notes].filter((s) => s && String(s).trim());
        const advicePreview = adviceBits.length
            ? String(adviceBits.join(' — ')).trim().slice(0, 220)
            : '';
        const content = advicePreview
            ? `Case #${id} resolved. Expert advice: ${advicePreview}${advicePreview.length >= 220 ? '…' : ''}`
            : `Your disease case #${id} has been resolved. Open the app for full treatment and notes from your extension officer.`;

        await NotificationService.notify({
            userId: result.rows[0].farmer_id,
            type: 'disease_warning',
            content,
            isCritical: false,
            sourceRef: `disease_case:${id}`
        });

        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        next(error);
    }
};

// @desc    Expert verify/override AI diagnosis
// @route   PATCH /api/disease/cases/:id/expert-diagnosis
// @access  Private (Extension Officer/Admin)
const updateExpertDiagnosis = async (req, res, next) => {
    const { id } = req.params;
    const { expert_diagnosis, severity } = req.body;

    try {
        const result = await db.query(
            `UPDATE disease_cases
             SET expert_diagnosis = $1,
                 severity = $2,
                 is_expert_verified = TRUE
             WHERE id = $3
             RETURNING *`,
            [JSON.stringify(expert_diagnosis), severity, id]
        );

        if (result.rows.length === 0) {
            res.status(404);
            throw new Error('Case not found');
        }

        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        next(error);
    }
};

// @desc    Get outbreak tracking stats by district and crop
// @route   GET /api/disease/outbreaks
// @access  Private (Extension Officer/Admin)
const getOutbreakStats = async (req, res, next) => {
    try {
        const result = await db.query(`
            SELECT 
                fp.location_details->>'district' as district,
                c.name as crop_name,
                count(*) as case_count,
                MAX(dc.severity) as highest_severity
            FROM disease_cases dc
            JOIN farmer_profiles fp ON fp.user_id = dc.farmer_id
            JOIN crops c ON c.id = dc.crop_id
            WHERE dc.created_at > NOW() - INTERVAL '30 days'
            GROUP BY district, crop_name
            ORDER BY case_count DESC
        `);

        res.json({ success: true, data: result.rows });
    } catch (error) {
        next(error);
    }
};

// @desc    Scan plant image using Google Gemini 1.5 Flash API
// @route   POST /api/disease/scan
// @access  Private
const scanImage = async (req, res, next) => {
    if (!req.file) {
        res.status(400);
        return next(new Error('Please upload an image'));
    }

    const imagePath = path.resolve(req.file.path);
    const expectedCrop = String(req.body.expected_crop || req.body.crop || '')
        .trim()
        .toLowerCase();

    const userId = req.user?.id ?? null;
    const estimatedTokens = 1400;

    try {
        console.log('[Disease Controller] Gemini 1.5 Flash scan started', imagePath);

        const { userPrompt, confidenceThreshold } = await loadAiAdminSettings();
        const aiResult = await geminiService.analyzeImage(imagePath, expectedCrop, { userPrompt });

        if (!aiResult.ok) {
            console.error('[Disease Controller] Gemini inference error:', aiResult.message);
            await insertScanLog(userId, 'failed', 'GEMINI_INFERENCE', aiResult.message || 'Gemini failed');
            await insertGeminiUsageRow(userId, 'error', 0);
            return res.status(500).json({
                success: false,
                error: 'Disease detection failed',
                message: aiResult.message || 'Gemini API failed to process image',
            });
        }

        // Special check for "Invalid Image"
        if (aiResult.disease === 'Invalid Image' || aiResult.confidence === 0) {
            await insertScanLog(userId, 'invalid_image', 'INVALID_IMAGE', 'Model rejected image as non-leaf');
            await insertGeminiUsageRow(userId, 'success', estimatedTokens);
            return res.status(200).json({
                success: false,
                code: 'INVALID_IMAGE',
                message: 'This does not look like a plant leaf. Please upload a clearer leaf image.',
                messageNe: 'यो बोटबिरुवाको पात जस्तो देखिएन। कृपया स्पष्ट पातको फोटो अपलोड गर्नुहोस्।',
            });
        }

        const confRatio = (Number(aiResult.confidence) || 0) / 100;
        const belowAdminThreshold = confRatio < confidenceThreshold;

        // Backward compatibility mapping for all frontend fields
        const payload = {
            cropType: aiResult.cropType,
            disease: aiResult.disease,
            confidence: aiResult.confidence,
            explanation: aiResult.explanation,
            description: aiResult.explanation, // Legacy field
            treatment: aiResult.treatment,
            recommendedAction: aiResult.treatment, // Legacy field
            prevention: aiResult.prevention,
            modelUsed: aiResult.modelUsed,
            status: aiResult.status,
            predictionStatus: aiResult.predictionStatus,
            predictedCrop: aiResult.predictedCrop,
            severity: aiResult.confidence > 70 ? 'high' : 'medium',
            image_url: `/uploads/${path.basename(imagePath)}`, // Return URL for escalation
            adminConfidenceThreshold: confidenceThreshold,
            belowAdminThreshold,
        };

        console.log(
            '[Disease Controller] Gemini scan complete. Disease:',
            payload.disease,
            'Confidence:',
            payload.confidence
        );

        await insertScanLog(userId, 'success', null, payload.disease || 'ok');
        await insertGeminiUsageRow(userId, 'success', estimatedTokens);

        return res.status(200).json({
            success: true,
            data: payload,
        });
    } catch (error) {
        console.error('[Disease Controller] Scan failed:', error.message);
        await insertScanLog(userId, 'failed', 'EXCEPTION', error.message);
        await insertGeminiUsageRow(userId, 'error', 0);
        return res.status(500).json({
            success: false,
            error: 'Disease detection failed',
            message: error.message,
        });
    } finally {
        // We no longer delete the image here because it's needed for Extension Officer review
        // if the farmer decides to escalate the case.
    }
};

module.exports = {
    getAdvisory,
    scanImage,
    escalateCase,
    getAssignedCases,
    resolveCase,
    updateExpertDiagnosis,
    getOutbreakStats,
    getMyCases
};
