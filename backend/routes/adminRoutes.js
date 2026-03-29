const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();
const {
    getAllUsers,
    updateUserRole,
    deleteUser,
    getSettings,
    updateSetting,
    addCrop,
    getHealthStatus
} = require('../controllers/adminController');
const {
    getPlatformAnalytics,
    getApiLogs,
    getRoleMatrix,
    getAuditLogs,
    getGeminiUsage,
    listKnowledgeBase,
    createKnowledgeArticle,
    updateKnowledgeArticle,
    deleteKnowledgeArticle,
    getScanFailures,
    getSyncBackupStatus,
    updateSyncBackupFields,
    listAnnouncements,
    createAnnouncement,
    patchAnnouncement,
    getHealthDetail,
} = require('../controllers/adminPlatformController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

router.use(protect);
router.use(authorize('admin'));

router.get('/users', getAllUsers);

router.put('/users/:id/role', [
    param('id').isNumeric().withMessage('Invalid user ID'),
    body('role').isIn(['farmer', 'extension_officer', 'admin']).withMessage('Invalid role'),
    validate
], updateUserRole);

router.delete('/users/:id', [
    param('id').isNumeric().withMessage('Invalid user ID'),
    validate
], deleteUser);

router.get('/settings', getSettings);

router.put('/settings/:key', [
    param('key').notEmpty().trim().escape(),
    body('value').notEmpty().withMessage('Value cannot be empty'),
    validate
], updateSetting);

router.post('/crops', [
    body('name').notEmpty().withMessage('Crop name is required').trim().escape(),
    body('variety').optional().trim().escape(),
    body('optimal_ph').optional().isFloat({ min: 0, max: 14 }),
    validate
], addCrop);

router.get('/health', getHealthStatus);
router.get('/health-detail', getHealthDetail);

router.get('/analytics', getPlatformAnalytics);
router.get('/api-logs', getApiLogs);
router.get('/roles', getRoleMatrix);
router.get('/audit-logs', getAuditLogs);
router.get('/gemini-usage', getGeminiUsage);
router.get('/scan-failures', getScanFailures);
router.get('/sync-backup', getSyncBackupStatus);
router.put('/sync-backup', updateSyncBackupFields);

router.get('/knowledge-base', listKnowledgeBase);
router.post('/knowledge-base', [
    body('title_en').notEmpty().trim(),
    body('content_en').notEmpty(),
    body('title_ne').optional().trim(),
    body('content_ne').optional(),
    body('category').optional().trim(),
    validate,
], createKnowledgeArticle);
router.put('/knowledge-base/:id', [
    param('id').isNumeric(),
    body('title_en').notEmpty().trim(),
    body('content_en').notEmpty(),
    body('title_ne').optional().trim(),
    body('content_ne').optional(),
    body('category').optional().trim(),
    validate,
], updateKnowledgeArticle);
router.delete('/knowledge-base/:id', [param('id').isNumeric(), validate], deleteKnowledgeArticle);

router.get('/announcements', listAnnouncements);
router.post('/announcements', [
    body('title').notEmpty().trim(),
    body('body').notEmpty(),
    body('type').optional().trim(),
    body('active').optional().isBoolean(),
    body('notify_all').optional().isBoolean(),
    validate,
], createAnnouncement);
router.patch('/announcements/:id', [
    param('id').isNumeric(),
    body('active').isBoolean(),
    validate,
], patchAnnouncement);

module.exports = router;
