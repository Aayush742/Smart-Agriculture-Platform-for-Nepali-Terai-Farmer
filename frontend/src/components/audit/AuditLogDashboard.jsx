import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  RefreshCw,
  Download,
  FileText,
  Radio,
  Shield,
  LogIn,
  ShieldAlert,
  KeyRound,
  UserCog,
  Globe,
  Skull,
} from 'lucide-react';
import api from '../../services/api';
import { t } from '../../utils/translations';
import { KPIStatCard } from '../shell/KPIStatCard';
import {
  enrichAllLogs,
  computeSecurityKpis,
  computeIncidentSidebar,
  groupKeyForDate,
} from './auditLogModel';
import { AuditFilterBar } from './AuditFilterBar';
import { LogEventCard } from './LogEventCard';
import { EventTimeline } from './EventTimeline';
import { IncidentSidebar } from './IncidentSidebar';

const PAGE = 20;
const SUGGESTIONS_ID = 'audit-search-suggestions';

function filterLogs(enriched, f) {
  const q = f.search.trim().toLowerCase();
  return enriched.filter((log) => {
    if (f.dateFrom) {
      const t = new Date(log.created_at).getTime();
      const start = new Date(`${f.dateFrom}T00:00:00`).getTime();
      if (t < start) return false;
    }
    if (f.dateTo) {
      const t = new Date(log.created_at).getTime();
      const end = new Date(`${f.dateTo}T23:59:59.999`).getTime();
      if (t > end) return false;
    }
    if (q) {
      const hay = [
        log.user_name,
        log.user_phone,
        log.ip_address,
        log.action,
        String(log.id),
        log.summary,
        log.requestId,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (f.eventType === 'auth' && !String(log.action).startsWith('auth.')) return false;
    if (f.eventType === 'admin' && !String(log.action).startsWith('admin.')) return false;
    if (f.eventType === 'permission' && log.action !== 'admin.user_role_change') return false;
    if (f.eventType === 'account' && log.action !== 'admin.user_delete') return false;
    if (f.severity !== 'all' && log.severity !== f.severity) return false;
    if (f.roleFilter !== 'all') {
      const r = log.user_role || log._details?.role;
      if (r !== f.roleFilter) return false;
    }
    if (f.moduleFilter !== 'all' && log.moduleKey !== f.moduleFilter) return false;
    if (f.outcomeTab === 'success' && log.action !== 'auth.login_success') return false;
    if (f.outcomeTab === 'failure' && log.action !== 'auth.login_failure') return false;
    if (f.suspiciousOnly && !log.isSuspicious) return false;
    return true;
  });
}

function exportCsv(rows) {
  const headers = ['id', 'created_at', 'action', 'user_name', 'user_role', 'ip_address', 'details_json'];
  const lines = [headers.join(',')];
  for (const r of rows) {
    const d = JSON.stringify(r._details || {}).replaceAll('"', '""');
    lines.push(
      [
        r.id,
        r.created_at,
        `"${String(r.action).replaceAll('"', '""')}"`,
        `"${String(r.user_name || '').replaceAll('"', '""')}"`,
        `"${String(r.user_role || '').replaceAll('"', '""')}"`,
        `"${String(r.ip_address || '').replaceAll('"', '""')}"`,
        `"${d}"`,
      ].join(',')
    );
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `audit-export-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function exportPrintable(rows, title) {
  const rowsHtml = rows
    .map(
      (r) => `<tr>
      <td>${r.id}</td><td>${new Date(r.created_at).toLocaleString()}</td>
      <td>${escapeHtml(r.action)}</td><td>${escapeHtml(r.user_name || '')}</td>
      <td>${escapeHtml(r.ip_address || '')}</td><td>${escapeHtml(r.summary)}</td>
    </tr>`
    )
    .join('');
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<!DOCTYPE html><html><head><title>${title}</title>
    <style>
      body{font-family:system-ui,sans-serif;padding:24px;color:#0f172a}
      h1{font-size:20px} table{border-collapse:collapse;width:100%;font-size:12px}
      th,td{border:1px solid #e2e8f0;padding:8px;text-align:left}
      th{background:#ecfdf5}
    </style></head><body>
    <h1>${title}</h1>
    <table><thead><tr><th>ID</th><th>Time</th><th>Action</th><th>User</th><th>IP</th><th>Summary</th></tr></thead>
    <tbody>${rowsHtml}</tbody></table>
    <script>window.onload=function(){window.print();}</script>
    </body></html>`);
  w.document.close();
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function AuditLogDashboard({ language, onBackToOverview }) {
  const ne = language === 'ne';
  const L = useMemo(() => {
    const g = (k) => t(`admin.auditPage.${k}`, language);
    return {
      title: g('title'),
      subtitle: g('subtitle'),
      back: g('backDashboard'),
      from: g('dateFrom'),
      to: g('dateTo'),
      exportCsv: g('exportCsv'),
      exportPdf: g('exportPdf'),
      refresh: g('refresh'),
      suspicious: g('suspiciousBadge'),
      liveStream: g('liveStream'),
      searchPh: g('searchPh'),
      eventType: g('eventType'),
      severity: g('severity'),
      actorRole: g('actorRole'),
      module: g('module'),
      allEvents: g('allEvents'),
      successTab: g('successTab'),
      failureTab: g('failureTab'),
      suspiciousOnly: g('suspiciousOnly'),
      viewCards: g('viewCards'),
      viewTimeline: g('viewTimeline'),
      loadMore: g('loadMore'),
      empty: g('empty'),
      emptyAll: g('emptyAll'),
      today: g('today'),
      yesterday: g('yesterday'),
      thisWeek: g('thisWeek'),
      older: g('older'),
      inspect: g('inspect'),
      expand: g('expand'),
      copyId: g('copyId'),
      related: g('related'),
      sessionTimeline: g('sessionTimeline'),
      risk: g('risk'),
      noGeo: g('noGeo'),
      user: g('metaUser'),
      ip: g('metaIp'),
      device: g('metaDevice'),
      district: g('metaDistrict'),
      moduleMeta: g('metaModule'),
      requestId: g('metaRequestId'),
      payload: g('payload'),
      locationMap: g('locationMap'),
      before: g('before'),
      after: g('after'),
      kpiLoginsOk: g('kpiLoginsOk'),
      kpiLoginsFail: g('kpiLoginsFail'),
      kpiRoleChanges: g('kpiRoleChanges'),
      kpiAdminActions: g('kpiAdminActions'),
      kpiSuspiciousIps: g('kpiSuspiciousIps'),
      kpiCritical: g('kpiCritical'),
      threatScore: g('threatScore'),
      topSuspiciousUsers: g('topSuspiciousUsers'),
      failedIps: g('failedIps'),
      affectedModules: g('affectedModules'),
      recentCritical: g('recentCritical'),
      none: g('none'),
      sidebarHint: g('sidebarHint'),
      loading: g('loading'),
      vsYesterday: g('vsYesterday'),
      all: g('all'),
    };
  }, [language, ne]);

  const [rawLogs, setRawLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [liveStream, setLiveStream] = useState(false);
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [eventType, setEventType] = useState('all');
  const [severity, setSeverity] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [outcomeTab, setOutcomeTab] = useState('all');
  const [suspiciousOnly, setSuspiciousOnly] = useState(false);
  const [viewMode, setViewMode] = useState('cards');
  const [expanded, setExpanded] = useState(() => new Set());
  const [timelineExpandedId, setTimelineExpandedId] = useState(null);
  const [visibleCount, setVisibleCount] = useState(PAGE);
  const listRef = useRef(null);
  const focusIdx = useRef(-1);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 500, offset: 0 };
      if (dateFrom) params.since = `${dateFrom}T00:00:00.000Z`;
      if (dateTo) params.until = `${dateTo}T23:59:59.999Z`;
      const res = await api.get('/api/admin/audit-logs', { params });
      setRawLogs(Array.isArray(res.data) ? res.data : []);
    } catch {
      setRawLogs([]);
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    if (!liveStream) return undefined;
    const id = setInterval(() => loadLogs(), 12000);
    return () => clearInterval(id);
  }, [liveStream, loadLogs]);

  const enriched = useMemo(() => enrichAllLogs(rawLogs, ne), [rawLogs, ne]);

  const filters = useMemo(
    () => ({
      search,
      dateFrom,
      dateTo,
      eventType,
      severity,
      roleFilter,
      moduleFilter,
      outcomeTab,
      suspiciousOnly,
    }),
    [search, dateFrom, dateTo, eventType, severity, roleFilter, moduleFilter, outcomeTab, suspiciousOnly]
  );

  const filtered = useMemo(() => filterLogs(enriched, filters), [enriched, filters]);

  const suspiciousCount = useMemo(() => enriched.filter((e) => e.isSuspicious).length, [enriched]);

  const kpis = useMemo(() => computeSecurityKpis(enriched), [enriched]);
  const incident = useMemo(() => computeIncidentSidebar(filtered, ne), [filtered, ne]);

  const visibleLogs = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  const groupedVisible = useMemo(() => {
    const labels = { today: L.today, yesterday: L.yesterday, week: L.thisWeek, older: L.older };
    const order = ['today', 'yesterday', 'week', 'older'];
    const buckets = { today: [], yesterday: [], week: [], older: [] };
    const now = new Date();
    for (const log of visibleLogs) {
      buckets[groupKeyForDate(log.created_at, now)].push(log);
    }
    return order.map((k) => ({ key: k, label: labels[k], items: buckets[k] })).filter((x) => x.items.length > 0);
  }, [visibleLogs, L]);

  const suggestionValues = useMemo(() => {
    const s = new Set();
    for (const e of enriched) {
      if (e.user_name) s.add(e.user_name);
      if (e.ip_address) s.add(e.ip_address);
      s.add(e.action);
      s.add(String(e.id));
    }
    return [...s].slice(0, 40);
  }, [enriched]);

  useEffect(() => {
    setVisibleCount(PAGE);
  }, [filters, enriched.length]);

  const hasMore = filtered.length > visibleCount;

  const toggleExpand = (id) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const inspect = (log) => {
    setExpanded((prev) => new Set(prev).add(log.id));
    requestAnimationFrame(() => {
      document.getElementById(`audit-card-${log.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const eventTypes = [
    { value: 'all', label: L.allEvents },
    { value: 'auth', label: ne ? 'प्रमाणीकरण' : 'Authentication' },
    { value: 'admin', label: ne ? 'प्रशासन' : 'Administration' },
    { value: 'permission', label: ne ? 'अनुमति' : 'Permissions' },
    { value: 'account', label: ne ? 'खाता' : 'Accounts' },
  ];
  const severities = [
    { value: 'all', label: L.all },
    { value: 'success', label: ne ? 'सफल' : 'Success' },
    { value: 'info', label: ne ? 'जानकारी' : 'Info' },
    { value: 'warning', label: ne ? 'चेतावनी' : 'Warning' },
    { value: 'critical', label: ne ? 'गम्भीर' : 'Critical' },
    { value: 'privileged', label: ne ? 'विशेषाधिकार' : 'Privileged' },
  ];
  const roles = [
    { value: 'all', label: L.all },
    { value: 'farmer', label: ne ? 'किसान' : 'Farmer' },
    { value: 'extension_officer', label: ne ? 'प्राविधिक' : 'Extension officer' },
    { value: 'admin', label: ne ? 'प्रशासक' : 'Admin' },
  ];
  const modules = [
    { value: 'all', label: L.all },
    { value: 'auth', label: ne ? 'प्रमाणीकरण' : 'Authentication' },
    { value: 'admin', label: ne ? 'प्रशासक' : 'Admin console' },
    { value: 'system', label: ne ? 'प्रणाली' : 'System' },
  ];

  const metaLabels = {
    user: L.user,
    ip: L.ip,
    device: L.device,
    district: L.district,
    module: L.moduleMeta,
    requestId: L.requestId,
    related: L.related,
    sessionTimeline: L.sessionTimeline,
    risk: L.risk,
    noGeo: L.noGeo,
    payload: L.payload,
    locationMap: L.locationMap,
    before: L.before,
    after: L.after,
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.matches?.('input,textarea,select')) return;
      const cards = listRef.current?.querySelectorAll?.('[data-audit-card]') || [];
      if (!cards.length) return;
      if (e.key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault();
        focusIdx.current = Math.min(focusIdx.current + 1, cards.length - 1);
        cards[focusIdx.current]?.focus();
      }
      if (e.key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault();
        focusIdx.current = Math.max(focusIdx.current - 1, 0);
        cards[focusIdx.current]?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [filtered.length]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[18px] border border-slate-100 bg-white p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onBackToOverview}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                {L.back}
              </button>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl border border-agri-100 bg-agri-50 px-3 py-1.5 text-xs font-semibold text-agri-900 transition hover:bg-agri-100"
              >
                {ne ? 'किसान ड्यासबोर्ड' : 'Farmer dashboard'}
              </Link>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{L.title}</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">{L.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {suspiciousCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-800">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden />
                {L.suspicious}: {suspiciousCount}
              </span>
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm">
              <Radio className={`h-3.5 w-3.5 ${liveStream ? 'text-agri-600' : 'text-slate-400'}`} aria-hidden />
              <span>{L.liveStream}</span>
              <input
                type="checkbox"
                className="sr-only"
                checked={liveStream}
                onChange={(e) => setLiveStream(e.target.checked)}
              />
              <span
                className={`relative h-5 w-9 rounded-full transition ${liveStream ? 'bg-agri-500' : 'bg-slate-200'}`}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${liveStream ? 'left-4' : 'left-0.5'}`}
                />
              </span>
            </label>
            <button
              type="button"
              onClick={() => loadLogs()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:border-agri-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden />
              {L.refresh}
            </button>
            <button
              type="button"
              onClick={() => exportCsv(filtered)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:border-agri-200"
            >
              <Download className="h-3.5 w-3.5" aria-hidden />
              {L.exportCsv}
            </button>
            <button
              type="button"
              onClick={() => exportPrintable(filtered, L.title)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-agri-200 bg-agri-50 px-3 py-2 text-xs font-semibold text-agri-900 shadow-sm hover:bg-agri-100"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden />
              {L.exportPdf}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-4">
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            {L.from}
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-agri-400 focus:outline-none focus:ring-2 focus:ring-agri-500/20"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            {L.to}
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-agri-400 focus:outline-none focus:ring-2 focus:ring-agri-500/20"
            />
          </label>
        </div>
      </div>

      {loading && rawLogs.length === 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-[18px] border border-slate-100 bg-slate-100/80"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <KPIStatCard
            icon={LogIn}
            label={L.kpiLoginsOk}
            value={String(kpis.loginsOk.value)}
            deltaPercent={kpis.loginsOk.delta}
            trend="flat"
            trendLabel={`${kpis.loginsOk.delta >= 0 ? '+' : ''}${kpis.loginsOk.delta}% ${L.vsYesterday}`}
            tone="emerald"
          />
          <KPIStatCard
            icon={ShieldAlert}
            label={L.kpiLoginsFail}
            value={String(kpis.loginsFail.value)}
            deltaPercent={kpis.loginsFail.delta}
            trend="flat"
            trendLabel={`${kpis.loginsFail.delta >= 0 ? '+' : ''}${kpis.loginsFail.delta}% ${L.vsYesterday}`}
            tone="amber"
          />
          <KPIStatCard
            icon={KeyRound}
            label={L.kpiRoleChanges}
            value={String(kpis.roleChanges.value)}
            deltaPercent={kpis.roleChanges.delta}
            trend="flat"
            trendLabel={`${kpis.roleChanges.delta >= 0 ? '+' : ''}${kpis.roleChanges.delta}% ${L.vsYesterday}`}
            tone="violet"
          />
          <KPIStatCard
            icon={UserCog}
            label={L.kpiAdminActions}
            value={String(kpis.adminActions.value)}
            deltaPercent={kpis.adminActions.delta}
            trend="flat"
            trendLabel={`${kpis.adminActions.delta >= 0 ? '+' : ''}${kpis.adminActions.delta}% ${L.vsYesterday}`}
            tone="slate"
          />
          <KPIStatCard
            icon={Globe}
            label={L.kpiSuspiciousIps}
            value={String(kpis.suspiciousIps.value)}
            deltaPercent={kpis.suspiciousIps.delta}
            trend="flat"
            trendLabel={`${kpis.suspiciousIps.delta >= 0 ? '+' : ''}${kpis.suspiciousIps.delta}% ${L.vsYesterday}`}
            tone="amber"
          />
          <KPIStatCard
            icon={Skull}
            label={L.kpiCritical}
            value={String(kpis.criticalAlerts.value)}
            deltaPercent={kpis.criticalAlerts.delta}
            trend="flat"
            trendLabel={`${kpis.criticalAlerts.delta >= 0 ? '+' : ''}${kpis.criticalAlerts.delta}% ${L.vsYesterday}`}
            tone="red"
          />
        </div>
      )}

      <AuditFilterBar
        search={search}
        onSearchChange={setSearch}
        eventType={eventType}
        onEventType={setEventType}
        severity={severity}
        onSeverity={setSeverity}
        roleFilter={roleFilter}
        onRoleFilter={setRoleFilter}
        moduleFilter={moduleFilter}
        onModuleFilter={setModuleFilter}
        outcomeTab={outcomeTab}
        onOutcomeTab={setOutcomeTab}
        suspiciousOnly={suspiciousOnly}
        onSuspiciousOnly={setSuspiciousOnly}
        viewMode={viewMode}
        onViewMode={setViewMode}
        suggestionsId={SUGGESTIONS_ID}
        suggestionValues={suggestionValues}
        labels={L}
        eventTypes={eventTypes}
        severities={severities}
        roles={roles}
        modules={modules}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 xl:col-span-9" ref={listRef}>
          {loading && rawLogs.length > 0 && (
            <div className="mb-3 flex items-center gap-2 text-xs font-medium text-agri-700">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden />
              {L.loading}
            </div>
          )}

          <AnimatePresence mode="popLayout">
            {filtered.length === 0 && !loading ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center rounded-[18px] border border-dashed border-slate-200 bg-white py-16 text-center shadow-card"
              >
                <Shield className="mb-3 h-12 w-12 text-slate-300" aria-hidden />
                <p className="text-sm font-semibold text-slate-700">{rawLogs.length === 0 ? L.emptyAll : L.empty}</p>
                <p className="mt-1 text-xs text-slate-500">j / k {ne ? 'कार्ड बीच नेभिगेट' : 'to move between cards'}</p>
              </motion.div>
            ) : viewMode === 'timeline' ? (
              <EventTimeline
                logs={filtered.slice(0, visibleCount)}
                expandedId={timelineExpandedId}
                onToggleExpand={(id) => setTimelineExpandedId((prev) => (prev === id ? null : id))}
                ne={ne}
                emptyLabel={L.empty}
              />
            ) : (
              <div className="space-y-8">
                {groupedVisible.map((section) => (
                  <section key={section.key}>
                    <h3 className="sticky top-[120px] z-10 -mx-1 mb-3 rounded-lg bg-emerald-50/95 px-3 py-2 text-xs font-bold uppercase tracking-wider text-agri-900 backdrop-blur-sm">
                      {section.label}
                    </h3>
                    <div className="space-y-4">
                      {section.items.map((log) => {
                        const isNew = liveStream && rawLogs[0]?.id === log.id;
                        return (
                          <motion.div
                            key={log.id}
                            layout
                            initial={false}
                            animate={
                              isNew
                                ? {
                                    boxShadow: [
                                      '0 0 0 0 rgba(34,197,94,0)',
                                      '0 0 0 6px rgba(34,197,94,0.2)',
                                      '0 0 0 0 rgba(34,197,94,0)',
                                    ],
                                  }
                                : {}
                            }
                            transition={{ duration: 1.1 }}
                          >
                            <LogEventCard
                              log={log}
                              allEnriched={filtered}
                              expanded={expanded.has(log.id)}
                              onToggleExpand={() => toggleExpand(log.id)}
                              ne={ne}
                              labels={metaLabels}
                              onInspect={inspect}
                            />
                          </motion.div>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </AnimatePresence>

          {hasMore && (
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + PAGE)}
              className="mt-6 w-full rounded-[18px] border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-agri-200 hover:bg-agri-50/50"
            >
              {L.loadMore}
            </button>
          )}
        </div>

        <div className="lg:col-span-4 xl:col-span-3">
          <IncidentSidebar incident={incident} labels={L} />
        </div>
      </div>
    </div>
  );
}
