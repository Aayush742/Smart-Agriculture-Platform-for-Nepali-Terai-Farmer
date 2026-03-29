const db = require('../config/db');
const apiLogBuffer = require('../services/apiLogBuffer');
const { ensurePlatformAdminTables } = require('../services/platformAdminTables');

const ROLE_MATRIX = {
  farmer: {
    label: 'Farmer',
    capabilities: [
      'Weather & irrigation recommendations',
      'Disease advisory & AI leaf scan',
      'Market prices & sale requests',
      'Shop orders & notifications',
    ],
  },
  extension_officer: {
    label: 'Extension officer',
    capabilities: [
      'Assigned disease cases & expert diagnosis',
      'Outbreak statistics',
      'Farmer escalation workflow',
    ],
  },
  admin: {
    label: 'System admin',
    capabilities: [
      'Full user & role management',
      'Market, shop, orders, and farmer sale flows',
      'Platform analytics, security audit log, and global notifications',
    ],
  },
};

const safeCount = async (sql, params = []) => {
  try {
    const r = await db.query(sql, params);
    return parseInt(r.rows[0]?.c ?? 0, 10) || 0;
  } catch {
    return null;
  }
};

// @route GET /api/admin/analytics
const getPlatformAnalytics = async (req, res, next) => {
  try {
    await ensurePlatformAdminTables();

    const [
      usersByRole,
      ordersByStatus,
      saleReq,
      diseaseCases,
      scans24h,
      products,
      marketRows,
      notifUnread,
    ] = await Promise.all([
      db.query(`SELECT role, COUNT(*)::int AS n FROM users GROUP BY role`).catch(() => ({ rows: [] })),
      db
        .query(`SELECT status, COUNT(*)::int AS n FROM orders GROUP BY status`)
        .catch(() => ({ rows: [] })),
      safeCount(`SELECT COUNT(*)::int AS c FROM sale_requests`),
      safeCount(`SELECT COUNT(*)::int AS c FROM disease_cases WHERE status = 'open'`),
      safeCount(
        `SELECT COUNT(*)::int AS c FROM disease_scan_logs WHERE created_at > NOW() - INTERVAL '24 hours'`
      ),
      safeCount(`SELECT COUNT(*)::int AS c FROM products`),
      safeCount(`SELECT COUNT(*)::int AS c FROM market_prices WHERE quoted_at >= CURRENT_DATE - 7`),
      safeCount(`SELECT COUNT(*)::int AS c FROM notifications WHERE status = 'unread'`),
    ]);

    const orderRevenue = await db
      .query(
        `SELECT COALESCE(SUM(total_amount), 0)::numeric AS rev FROM orders WHERE status IN ('delivered','shipped')`
      )
      .catch(() => ({ rows: [{ rev: 0 }] }));

    res.json({
      usersByRole: usersByRole.rows,
      ordersByStatus: ordersByStatus.rows,
      saleRequestsTotal: saleReq,
      openDiseaseCases: diseaseCases,
      diseaseScansLast24h: scans24h,
      productCount: products,
      marketPriceRowsLast7Days: marketRows,
      unreadNotificationsPlatform: notifUnread,
      shopRevenueDeliveredOrShipped: orderRevenue.rows[0]?.rev ?? 0,
      generatedAt: new Date().toISOString(),
    });
  } catch (e) {
    next(e);
  }
};

// @route GET /api/admin/api-logs
const getApiLogs = (req, res) => {
  const limit = parseInt(req.query.limit, 10) || 150;
  res.json({ logs: apiLogBuffer.getRecent(limit) });
};

// @route GET /api/admin/roles
const getRoleMatrix = (req, res) => {
  res.json({ roles: ROLE_MATRIX });
};

// @route GET /api/admin/audit-logs
const getAuditLogs = async (req, res, next) => {
  try {
    await ensurePlatformAdminTables();
    const limit = Math.min(parseInt(req.query.limit, 10) || 100, 500);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const since = req.query.since ? String(req.query.since).trim() : '';
    const until = req.query.until ? String(req.query.until).trim() : '';

    const parts = [];
    const params = [];
    let i = 1;
    if (since) {
      parts.push(`a.created_at >= $${i}::timestamptz`);
      params.push(since);
      i += 1;
    }
    if (until) {
      parts.push(`a.created_at <= $${i}::timestamptz`);
      params.push(until);
      i += 1;
    }
    const limitPh = i;
    params.push(limit);
    i += 1;
    const offsetPh = i;
    params.push(offset);
    const whereSql = parts.length ? `WHERE ${parts.join(' AND ')}` : '';

    const result = await db.query(
      `SELECT a.id, a.user_id, a.action, a.details, a.ip_address, a.created_at,
              u.name AS user_name, u.phone AS user_phone, u.role AS user_role
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ${whereSql}
       ORDER BY a.created_at DESC
       LIMIT $${limitPh} OFFSET $${offsetPh}`,
      params
    );
    res.json(result.rows);
  } catch (e) {
    next(e);
  }
};

// @route GET /api/admin/gemini-usage
const getGeminiUsage = async (req, res, next) => {
  try {
    await ensurePlatformAdminTables();
    const days = Math.min(parseInt(req.query.days, 10) || 7, 90);
    const summary = await db.query(
      `SELECT status, COUNT(*)::int AS n
       FROM api_usage
       WHERE service_name = 'gemini' AND created_at > NOW() - ($1::integer * INTERVAL '1 day')
       GROUP BY status`,
      [days]
    );
    const recent = await db.query(
      `SELECT id, endpoint, user_id, status, tokens_used, created_at
       FROM api_usage
       WHERE service_name = 'gemini'
       ORDER BY created_at DESC
       LIMIT 80`
    );
    const total = await db.query(
      `SELECT COUNT(*)::int AS c, COALESCE(SUM(tokens_used), 0)::bigint AS tokens
       FROM api_usage
       WHERE service_name = 'gemini' AND created_at > NOW() - ($1::integer * INTERVAL '1 day')`,
      [days]
    );
    res.json({
      days,
      byStatus: summary.rows,
      recent: recent.rows,
      totals: total.rows[0] || { c: 0, tokens: 0 },
      note:
        'Token counts are estimates per request when the SDK does not return usage metadata. Tune in geminiService if needed.',
    });
  } catch (e) {
    next(e);
  }
};

// @route GET /api/admin/knowledge-base
const listKnowledgeBase = async (req, res, next) => {
  try {
    await ensurePlatformAdminTables();
    const r = await db.query(
      `SELECT k.*, u.name AS author_name
       FROM knowledge_base k
       LEFT JOIN users u ON u.id = k.author_id
       ORDER BY k.updated_at DESC NULLS LAST, k.id DESC`
    );
    res.json(r.rows);
  } catch (e) {
    next(e);
  }
};

// @route POST /api/admin/knowledge-base
const createKnowledgeArticle = async (req, res, next) => {
  try {
    await ensurePlatformAdminTables();
    const { title_en, title_ne, content_en, content_ne, category } = req.body;
    if (!title_en || !content_en) {
      res.status(400);
      throw new Error('title_en and content_en are required');
    }
    const r = await db.query(
      `INSERT INTO knowledge_base (title_en, title_ne, content_en, content_ne, category, author_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        String(title_en).trim(),
        title_ne ? String(title_ne).trim() : null,
        String(content_en),
        content_ne ? String(content_ne) : null,
        category || 'general',
        req.user.id,
      ]
    );
    res.status(201).json(r.rows[0]);
  } catch (e) {
    next(e);
  }
};

// @route PUT /api/admin/knowledge-base/:id
const updateKnowledgeArticle = async (req, res, next) => {
  try {
    await ensurePlatformAdminTables();
    const { id } = req.params;
    const { title_en, title_ne, content_en, content_ne, category } = req.body;
    if (!title_en || !content_en) {
      res.status(400);
      throw new Error('title_en and content_en are required');
    }
    const r = await db.query(
      `UPDATE knowledge_base SET
         title_en = $1,
         title_ne = $2,
         content_en = $3,
         content_ne = $4,
         category = $5,
         updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [
        String(title_en).trim(),
        title_ne ? String(title_ne).trim() : null,
        String(content_en),
        content_ne ? String(content_ne) : null,
        category || 'general',
        id,
      ]
    );
    if (r.rows.length === 0) {
      res.status(404);
      throw new Error('Article not found');
    }
    res.json(r.rows[0]);
  } catch (e) {
    next(e);
  }
};

// @route DELETE /api/admin/knowledge-base/:id
const deleteKnowledgeArticle = async (req, res, next) => {
  try {
    await ensurePlatformAdminTables();
    const r = await db.query(`DELETE FROM knowledge_base WHERE id = $1 RETURNING id`, [req.params.id]);
    if (r.rows.length === 0) {
      res.status(404);
      throw new Error('Article not found');
    }
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
};

// @route GET /api/admin/scan-failures
const getScanFailures = async (req, res, next) => {
  try {
    await ensurePlatformAdminTables();
    const limit = Math.min(parseInt(req.query.limit, 10) || 100, 400);
    const r = await db.query(
      `SELECT l.*, u.name AS user_name, u.phone AS user_phone
       FROM disease_scan_logs l
       LEFT JOIN users u ON u.id = l.user_id
       WHERE l.status != 'success'
       ORDER BY l.created_at DESC
       LIMIT $1`,
      [limit]
    );
    const counts = await db.query(
      `SELECT status, COUNT(*)::int AS n
       FROM disease_scan_logs
       WHERE created_at > NOW() - INTERVAL '30 days'
       GROUP BY status`
    );
    res.json({ recentFailures: r.rows, last30DaysByStatus: counts.rows });
  } catch (e) {
    next(e);
  }
};

// @route GET /api/admin/sync-backup
const getSyncBackupStatus = async (req, res, next) => {
  try {
    await ensurePlatformAdminTables();
    const keys = [
      'market_cron_last_run',
      'market_cron_last_status',
      'last_db_backup_at',
      'last_db_backup_status',
    ];
    const r = await db.query(
      `SELECT key, value FROM system_settings WHERE key = ANY($1::text[])`,
      [keys]
    );
    const map = Object.fromEntries(r.rows.map((row) => [row.key, row.value]));
    const dbStart = Date.now();
    await db.query('SELECT 1');
    const dbMs = Date.now() - dbStart;
    res.json({
      serverUptimeSec: Math.floor(process.uptime()),
      databaseLatencyMs: dbMs,
      marketCronLastRun: map.market_cron_last_run || null,
      marketCronLastStatus: map.market_cron_last_status || null,
      lastDbBackupAt: map.last_db_backup_at || null,
      lastDbBackupStatus: map.last_db_backup_status || 'unknown',
      mobileSyncNote:
        'Farmers sync offline actions via the browser queue when back online; server has no pending queue unless you add a sync worker.',
    });
  } catch (e) {
    next(e);
  }
};

// @route PUT /api/admin/sync-backup
const updateSyncBackupFields = async (req, res, next) => {
  try {
    await ensurePlatformAdminTables();
    const { last_db_backup_at, last_db_backup_status } = req.body;
    if (last_db_backup_at != null) {
      await db.query(
        `UPDATE system_settings SET value = $1, updated_at = NOW() WHERE key = 'last_db_backup_at'`,
        [String(last_db_backup_at)]
      );
    }
    if (last_db_backup_status != null) {
      await db.query(
        `UPDATE system_settings SET value = $1, updated_at = NOW() WHERE key = 'last_db_backup_status'`,
        [String(last_db_backup_status)]
      );
    }
    const r = await db.query(`SELECT key, value FROM system_settings WHERE key IN ('last_db_backup_at','last_db_backup_status')`);
    res.json(Object.fromEntries(r.rows.map((x) => [x.key, x.value])));
  } catch (e) {
    next(e);
  }
};

// @route GET /api/admin/announcements
const listAnnouncements = async (req, res, next) => {
  try {
    await ensurePlatformAdminTables();
    const r = await db.query(
      `SELECT a.*, u.name AS author_name
       FROM platform_announcements a
       LEFT JOIN users u ON u.id = a.created_by
       ORDER BY a.created_at DESC`
    );
    res.json(r.rows);
  } catch (e) {
    next(e);
  }
};

// @route POST /api/admin/announcements
const createAnnouncement = async (req, res, next) => {
  try {
    await ensurePlatformAdminTables();
    const { title, body, type, active, notify_all } = req.body;
    if (!title || !body) {
      res.status(400);
      throw new Error('title and body are required');
    }
    const ins = await db.query(
      `INSERT INTO platform_announcements (title, body, type, active, notify_all, created_by)
       VALUES ($1, $2, $3, COALESCE($4, TRUE), COALESCE($5, FALSE), $6)
       RETURNING *`,
      [
        String(title).trim(),
        String(body),
        type || 'info',
        active,
        notify_all,
        req.user.id,
      ]
    );
    const row = ins.rows[0];
    let notificationsInserted = 0;
    if (notify_all) {
      const content = `[Platform] ${row.title}: ${row.body}`.slice(0, 4000);
      const n = await db.query(
        `INSERT INTO notifications (user_id, type, content, status)
         SELECT id, 'system', $1, 'unread' FROM users WHERE is_active = TRUE`,
        [content]
      );
      notificationsInserted = n.rowCount;
    }
    res.status(201).json({ announcement: row, notificationsInserted });
  } catch (e) {
    next(e);
  }
};

// @route PATCH /api/admin/announcements/:id
const patchAnnouncement = async (req, res, next) => {
  try {
    await ensurePlatformAdminTables();
    const { id } = req.params;
    const { active } = req.body;
    const r = await db.query(
      `UPDATE platform_announcements SET active = COALESCE($1, active) WHERE id = $2 RETURNING *`,
      [active, id]
    );
    if (r.rows.length === 0) {
      res.status(404);
      throw new Error('Not found');
    }
    res.json(r.rows[0]);
  } catch (e) {
    next(e);
  }
};

// @route GET /api/admin/health-detail — extended health for control center
const getHealthDetail = async (req, res, next) => {
  try {
    await ensurePlatformAdminTables();
    const t0 = Date.now();
    await db.query('SELECT 1');
    const dbMs = Date.now() - t0;
    res.json({
      status: 'success',
      timestamp: new Date().toISOString(),
      services: {
        database: { status: 'connected', latencyMs: dbMs },
        server: { status: 'running', uptimeSec: Math.floor(process.uptime()) },
        gemini: {
          configured: Boolean(process.env.GEMINI_API_KEY),
          model: process.env.GEMINI_MODEL || 'gemini-flash-latest',
        },
      },
      apiLogBufferSize: apiLogBuffer.MAX,
    });
  } catch (error) {
    res.json({
      status: 'partial_failure',
      services: {
        database: { status: 'disconnected', error: error.message },
      },
    });
  }
};

module.exports = {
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
};
