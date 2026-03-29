/** @typedef {{ id: number, user_id: number|null, action: string, details: unknown, ip_address: string|null, created_at: string, user_name?: string|null, user_phone?: string|null, user_role?: string|null }} RawAuditLog */

export const SEVERITY_KEYS = ['success', 'info', 'warning', 'critical', 'privileged'];

/** @type {Record<string, { stripe: string, badge: string, label: string }>} */
export const SEVERITY_STYLE = {
  success: {
    stripe: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    label: 'Success',
  },
  info: {
    stripe: 'bg-sky-500',
    badge: 'bg-sky-50 text-sky-900 border-sky-200',
    label: 'Info',
  },
  warning: {
    stripe: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-900 border-amber-200',
    label: 'Warning',
  },
  critical: {
    stripe: 'bg-red-600',
    badge: 'bg-red-50 text-red-900 border-red-200',
    label: 'Critical',
  },
  privileged: {
    stripe: 'bg-violet-600',
    badge: 'bg-violet-50 text-violet-900 border-violet-200',
    label: 'Privileged',
  },
};

export function parseDetails(raw) {
  if (raw == null) return {};
  if (typeof raw === 'object' && !Array.isArray(raw)) return { ...raw };
  if (typeof raw === 'string') {
    try {
      const o = JSON.parse(raw);
      return typeof o === 'object' && o !== null && !Array.isArray(o) ? o : {};
    } catch {
      return {};
    }
  }
  return {};
}

export function formatRoleKey(role, ne) {
  if (!role) return ne ? '—' : '—';
  const m = {
    admin: ne ? 'प्रशासक' : 'Admin',
    extension_officer: ne ? 'प्राविधिक अधिकृत' : 'Extension officer',
    farmer: ne ? 'किसान' : 'Farmer',
  };
  return m[role] || role;
}

function startOfLocalDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
}

function isOffHoursAdmin(ts, role) {
  if (role !== 'admin') return false;
  const h = new Date(ts).getHours();
  return h >= 0 && h < 5;
}

/**
 * @param {RawAuditLog} log
 * @param {Map<string, number>} ipFailCounts
 * @param {boolean} ne
 */
export function enrichAuditLog(log, ipFailCounts, ne) {
  const details = parseDetails(log.details);
  const action = String(log.action || '');
  const ip = log.ip_address || '';
  const actorName = log.user_name || (log.user_id ? `${ne ? 'प्रयोगकर्ता' : 'User'} #${log.user_id}` : ne ? 'अतिथि' : 'Guest');
  const roleFromUser = log.user_role || details.role || null;
  const loginRole = details.role || null;

  /** @type {string[]} */
  const suspiciousReasons = [];

  let severity = 'info';
  let eventType = ne ? 'प्रणाली' : 'System';
  let moduleKey = 'system';

  if (action === 'auth.login_success') {
    severity = 'success';
    eventType = ne ? 'प्रमाणीकरण' : 'Authentication';
    moduleKey = 'auth';
    if (isOffHoursAdmin(log.created_at, loginRole)) {
      suspiciousReasons.push(ne ? 'राति/बिहान प्रशासक लगइन' : 'Off-hours admin login');
    }
  } else if (action === 'auth.login_failure') {
    severity = 'warning';
    eventType = ne ? 'प्रमाणीकरण' : 'Authentication';
    moduleKey = 'auth';
    suspiciousReasons.push(ne ? 'असफल लगइन प्रयास' : 'Failed login attempt');
    const fc = ip ? ipFailCounts.get(ip) || 0 : 0;
    if (fc >= 3) {
      suspiciousReasons.push(ne ? 'यो IP बाट दोहोरिएका असफल प्रयास' : 'Repeated failures from this IP');
    }
  } else if (action === 'admin.user_role_change') {
    severity = 'privileged';
    eventType = ne ? 'अनुमति' : 'Permissions';
    moduleKey = 'admin';
    suspiciousReasons.push(ne ? 'भूमिका परिवर्तन (विशेषाधिकार)' : 'Role change (privileged)');
  } else if (action === 'admin.user_delete') {
    severity = 'critical';
    eventType = ne ? 'खाता' : 'Accounts';
    moduleKey = 'admin';
    suspiciousReasons.push(ne ? 'प्रयोगकर्ता हटाइयो' : 'User account removed');
  } else if (action.startsWith('admin.')) {
    severity = 'info';
    eventType = ne ? 'प्रशासन' : 'Administration';
    moduleKey = 'admin';
  } else if (action.startsWith('auth.')) {
    severity = 'info';
    eventType = ne ? 'प्रमाणीकरण' : 'Authentication';
    moduleKey = 'auth';
  }

  const summary = humanSummary(action, details, actorName, ne);
  const moduleLabel =
    moduleKey === 'auth'
      ? ne
        ? 'प्रमाणीकरण'
        : 'Authentication'
      : moduleKey === 'admin'
        ? ne
          ? 'प्रशासक कन्सोल'
          : 'Admin console'
        : ne
          ? 'प्रणाली'
          : 'System';

  return {
    ...log,
    _details: details,
    severity,
    eventType,
    moduleKey,
    moduleLabel,
    summary,
    displayRole: formatRoleKey(roleFromUser || loginRole, ne),
    suspiciousReasons,
    isSuspicious: suspiciousReasons.length > 0,
    requestId: `aud-${log.id}`,
  };
}

function humanSummary(action, details, actorName, ne) {
  if (action === 'auth.login_success') {
    return ne ? `${actorName} सफलतापूर्वक लग इन भयो` : `${actorName} logged in successfully`;
  }
  if (action === 'auth.login_failure') {
    const id = details.identifier ? String(details.identifier).slice(0, 24) : '';
    return ne
      ? `असफल लगइन प्रयास${id ? ` (${id}${id.length >= 24 ? '…' : ''})` : ''}`
      : `Failed login attempt${id ? ` (${id}${id.length >= 24 ? '…' : ''})` : ''}`;
  }
  if (action === 'admin.user_role_change') {
    const nr = details.newRole ? formatRoleKey(details.newRole, ne) : '?';
    const tid = details.targetUserId != null ? `#${details.targetUserId}` : '';
    return ne
      ? `प्रयोगकर्ता ${tid} को भूमिका ${nr} मा अद्यावधिक गरियो`
      : `Role updated to ${nr} for user ${tid}`;
  }
  if (action === 'admin.user_delete') {
    const n = details.deletedName || (details.deletedUserId != null ? `#${details.deletedUserId}` : '');
    return ne ? `प्रयोगकर्ता ${n} हटाइयो` : `User ${n} was deleted from the platform`;
  }
  return ne ? `${actorName}: ${action}` : `${actorName}: ${action}`;
}

export function buildIpFailureCounts(logs) {
  const m = new Map();
  for (const log of logs) {
    const ip = log.ip_address;
    if (!ip || log.action !== 'auth.login_failure') continue;
    m.set(ip, (m.get(ip) || 0) + 1);
  }
  return m;
}

/**
 * @param {RawAuditLog[]} logs
 * @param {boolean} ne
 */
export function enrichAllLogs(logs, ne) {
  const ipFail = buildIpFailureCounts(logs);
  return logs.map((l) => enrichAuditLog(l, ipFail, ne));
}

/** Exported for grouping visible slices in the audit UI. */
export function groupKeyForDate(iso, now = new Date()) {
  const t = new Date(iso).getTime();
  const t0 = startOfLocalDay(now);
  const t1 = t0 - 86400000;
  const tWeek = t0 - 7 * 86400000;
  if (t >= t0) return 'today';
  if (t >= t1) return 'yesterday';
  if (t >= tWeek) return 'week';
  return 'older';
}

/**
 * @param {ReturnType<typeof enrichAuditLog>[]} enriched
 */
export function groupByPeriod(enriched, now = new Date()) {
  const order = ['today', 'yesterday', 'week', 'older'];
  /** @type {Record<string, typeof enriched>} */
  const buckets = { today: [], yesterday: [], week: [], older: [] };
  for (const e of enriched) {
    buckets[groupKeyForDate(e.created_at, now)].push(e);
  }
  return order.map((k) => ({ key: k, items: buckets[k] }));
}

function countInRange(logs, predicate, start, end) {
  return logs.filter((l) => {
    const t = new Date(l.created_at).getTime();
    if (start != null && t < start) return false;
    if (end != null && t > end) return false;
    return predicate(l);
  }).length;
}

/**
 * KPI deltas: compare window A (e.g. today) vs window B (yesterday) — same length in hours for simplicity use calendar days.
 */
export function computeSecurityKpis(enriched, now = new Date()) {
  const t0 = startOfLocalDay(now);
  const t1 = t0 - 86400000;
  const t2 = t1 - 86400000;

  const todayStart = t0;
  const todayEnd = now.getTime();
  const yStart = t1;
  const yEnd = t0;

  const okToday = countInRange(
    enriched,
    (l) => l.action === 'auth.login_success',
    todayStart,
    todayEnd
  );
  const okYesterday = countInRange(enriched, (l) => l.action === 'auth.login_success', yStart, yEnd);

  const failToday = countInRange(
    enriched,
    (l) => l.action === 'auth.login_failure',
    todayStart,
    todayEnd
  );
  const failYesterday = countInRange(enriched, (l) => l.action === 'auth.login_failure', yStart, yEnd);

  const roleToday = countInRange(
    enriched,
    (l) => l.action === 'admin.user_role_change',
    todayStart,
    todayEnd
  );
  const roleYesterday = countInRange(enriched, (l) => l.action === 'admin.user_role_change', yStart, yEnd);

  const adminToday = countInRange(
    enriched,
    (l) => String(l.action || '').startsWith('admin.'),
    todayStart,
    todayEnd
  );
  const adminYesterday = countInRange(enriched, (l) => String(l.action || '').startsWith('admin.'), yStart, yEnd);

  const ipFail = buildIpFailureCounts(enriched);
  let suspiciousIps = 0;
  ipFail.forEach((n) => {
    if (n >= 2) suspiciousIps += 1;
  });
  // crude "prior" for IPs: count from yesterday's failures only
  const yFails = enriched.filter(
    (l) => l.action === 'auth.login_failure' && new Date(l.created_at).getTime() >= yStart && new Date(l.created_at).getTime() < yEnd
  );
  const yMap = buildIpFailureCounts(yFails);
  let suspiciousIpsYesterday = 0;
  yMap.forEach((n) => {
    if (n >= 2) suspiciousIpsYesterday += 1;
  });

  const criticalToday = enriched.filter(
    (l) =>
      new Date(l.created_at).getTime() >= todayStart &&
      (l.severity === 'critical' || (l.action === 'admin.user_delete' && l.isSuspicious))
  ).length;
  const criticalYesterday = enriched.filter(
    (l) =>
      new Date(l.created_at).getTime() >= yStart &&
      new Date(l.created_at).getTime() < yEnd &&
      (l.severity === 'critical' || l.action === 'admin.user_delete')
  ).length;

  const delta = (a, b) => {
    if (b === 0) return a > 0 ? 100 : 0;
    return Math.round(((a - b) / b) * 100);
  };

  return {
    loginsOk: { value: okToday, delta: delta(okToday, okYesterday), trend: okToday >= okYesterday ? 'up' : 'down' },
    loginsFail: { value: failToday, delta: delta(failToday, failYesterday), trend: failToday > failYesterday ? 'up' : 'down' },
    roleChanges: { value: roleToday, delta: delta(roleToday, roleYesterday), trend: roleToday >= roleYesterday ? 'flat' : 'down' },
    adminActions: { value: adminToday, delta: delta(adminToday, adminYesterday), trend: adminToday >= adminYesterday ? 'up' : 'flat' },
    suspiciousIps: {
      value: suspiciousIps,
      delta: delta(suspiciousIps, suspiciousIpsYesterday),
      trend: suspiciousIps > suspiciousIpsYesterday ? 'up' : 'down',
    },
    criticalAlerts: {
      value: criticalToday,
      delta: delta(criticalToday, criticalYesterday),
      trend: criticalToday > criticalYesterday ? 'up' : 'flat',
    },
  };
}

export function riskNarrative(log, ne) {
  const parts = [];
  if (log.severity === 'critical') parts.push(ne ? 'उच्च प्रभाव कार्य।' : 'High-impact account action.');
  if (log.severity === 'privileged') parts.push(ne ? 'विशेषाधिकार प्रशासन परिवर्तन।' : 'Privileged administrative change.');
  if (log.action === 'auth.login_failure') parts.push(ne ? 'प्रमाणीकरण असफल — ब्रुटफोर्स जाँच गर्नुहोस्।' : 'Authentication failure — review for brute-force patterns.');
  if (log.suspiciousReasons.length) {
    parts.push(log.suspiciousReasons.join(ne ? ' ' : ' '));
  }
  if (!parts.length) return ne ? 'कुनै असामान्य संकेत छैन।' : 'No abnormal signals for this event.';
  return parts.join(' ');
}

export function relatedEvents(log, allEnriched, limit = 5) {
  const uid = log.user_id;
  const ip = log.ip_address;
  return allEnriched
    .filter((e) => e.id !== log.id && (e.user_id === uid || (ip && e.ip_address === ip)))
    .slice(0, limit);
}

export function sessionTimelineForUser(log, allEnriched, limit = 8) {
  if (!log.user_id) return [];
  return allEnriched
    .filter((e) => e.user_id === log.user_id && String(e.action || '').startsWith('auth.'))
    .slice(0, limit);
}

/**
 * @param {ReturnType<typeof enrichAuditLog>[]} enriched
 */
export function computeIncidentSidebar(enriched, ne) {
  const failByIp = new Map();
  const failByUserLabel = new Map();
  const moduleHits = new Map();
  const critical = [];

  for (const e of enriched) {
    if (e.action === 'auth.login_failure' && e.ip_address) {
      failByIp.set(e.ip_address, (failByIp.get(e.ip_address) || 0) + 1);
    }
    if (e.isSuspicious && e.user_name) {
      failByUserLabel.set(e.user_name, (failByUserLabel.get(e.user_name) || 0) + 1);
    }
    const mod = e.moduleLabel;
    moduleHits.set(mod, (moduleHits.get(mod) || 0) + 1);
    if (e.severity === 'critical' || e.action === 'admin.user_role_change') {
      critical.push(e);
    }
  }

  const topIps = [...failByIp.entries()]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const topUsers = [...failByUserLabel.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const topModules = [...moduleHits.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);

  const threatScore = Math.min(
    100,
    topIps.length * 12 + topUsers.length * 10 + critical.filter((c) => c.action === 'admin.user_delete').length * 15
  );

  return {
    topIps,
    topUsers,
    topModules,
    critical: critical.slice(0, 6),
    threatScore,
    threatLabel:
      threatScore >= 60
        ? ne
          ? 'उच्च निगरानी'
          : 'Elevated watch'
        : threatScore >= 30
          ? ne
            ? 'मध्यम'
            : 'Moderate'
          : ne
            ? 'सामान्य'
            : 'Nominal',
  };
}

const UA_HINT = /Mobile|Android|iPhone|iPad|Windows NT|Macintosh|Chrome|Firefox|Safari|Edg/i;

export function deviceHint(details) {
  const ua = details && typeof details.userAgent === 'string' ? details.userAgent : '';
  if (!ua) return null;
  const m = ua.match(UA_HINT);
  return m ? ua.slice(0, 120) : ua.slice(0, 80);
}
