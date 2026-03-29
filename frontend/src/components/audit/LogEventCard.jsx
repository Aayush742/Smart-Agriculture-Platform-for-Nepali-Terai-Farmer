import { useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LogIn,
  ShieldAlert,
  KeyRound,
  UserX,
  Activity,
  ChevronDown,
  Copy,
  ScanSearch,
  AlertTriangle,
} from 'lucide-react';
import { SEVERITY_STYLE } from './auditLogModel';
import { SeverityBadge } from './SeverityBadge';
import { ExpandableMetadataPanel } from './ExpandableMetadataPanel';

function EventIcon({ action }) {
  const a = String(action || '');
  if (a === 'auth.login_success') return LogIn;
  if (a === 'auth.login_failure') return ShieldAlert;
  if (a === 'admin.user_role_change') return KeyRound;
  if (a === 'admin.user_delete') return UserX;
  return Activity;
}

export function LogEventCard({
  log,
  allEnriched,
  expanded,
  onToggleExpand,
  ne,
  labels,
  onInspect,
}) {
  const stripe = SEVERITY_STYLE[log.severity]?.stripe || SEVERITY_STYLE.info.stripe;
  const Icon = EventIcon(log.action);
  const initial = (log.user_name || '?').charAt(0).toUpperCase();

  const copyId = useCallback(() => {
    const text = String(log.id);
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text);
  }, [log.id]);

  return (
    <motion.article
      id={`audit-card-${log.id}`}
      data-audit-card
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggleExpand();
        }
      }}
      className={`group relative flex flex-col overflow-hidden rounded-[18px] border bg-white shadow-card transition-shadow duration-200 hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-agri-500/40 ${
        log.isSuspicious ? 'border-red-300 ring-1 ring-red-200/60' : 'border-slate-100'
      }`}
    >
      <div className="flex min-h-0 min-w-0 flex-1">
      <div className={`w-1 shrink-0 ${stripe}`} aria-hidden />

      <div className="flex min-w-0 flex-1 flex-col sm:flex-row">
        <div className="flex gap-3 border-b border-slate-50 p-4 sm:w-[200px] sm:shrink-0 sm:flex-col sm:border-b-0 sm:border-r sm:border-slate-100">
          <div className="relative">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-agri-50 text-agri-700 ring-1 ring-agri-100">
              <Icon className="h-5 w-5" aria-hidden />
            </div>
            {log.isSuspicious && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white shadow-sm">
                <AlertTriangle className="h-3 w-3" aria-hidden />
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <SeverityBadge severity={log.severity} />
            <p className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{log.eventType}</p>
            <div className="mt-2 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">
                {initial}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-800">{log.user_name || '—'}</p>
                <p className="text-[10px] text-slate-500">{log.displayRole}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="min-w-0 flex-1 p-4">
          <p className="text-sm font-semibold leading-snug text-slate-900">{log.summary}</p>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
            <span>
              <span className="text-slate-400">{labels.user}: </span>
              {log.user_name || (log.user_id ? `#${log.user_id}` : '—')}
            </span>
            <span>
              <span className="text-slate-400">{labels.module}: </span>
              {log.moduleLabel}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-row items-center justify-between gap-2 border-t border-slate-50 p-4 sm:w-[200px] sm:flex-col sm:items-stretch sm:justify-center sm:border-l sm:border-t-0 sm:border-slate-100">
          <time className="text-xs text-slate-400 sm:text-right">{new Date(log.created_at).toLocaleString()}</time>
          <div className="flex flex-wrap gap-1 sm:justify-end">
            <button
              type="button"
              onClick={() => onInspect?.(log)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 transition hover:border-agri-200 hover:bg-agri-50 hover:text-agri-800"
            >
              <ScanSearch className="h-3.5 w-3.5" aria-hidden />
              {labels.inspect}
            </button>
            <button
              type="button"
              onClick={() => onToggleExpand()}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 transition hover:border-agri-200 hover:bg-agri-50 hover:text-agri-800"
            >
              <ChevronDown className={`h-3.5 w-3.5 transition ${expanded ? 'rotate-180' : ''}`} aria-hidden />
              {labels.expand}
            </button>
            <button
              type="button"
              onClick={copyId}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 transition hover:border-agri-200 hover:bg-agri-50 hover:text-agri-800"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden />
              {labels.copyId}
            </button>
          </div>
        </div>
      </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="exp"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="w-full overflow-hidden border-t border-slate-100"
          >
            <ExpandableMetadataPanel log={log} allEnriched={allEnriched} ne={ne} labels={labels} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}
