import { motion } from 'framer-motion';
import { SEVERITY_STYLE } from './auditLogModel';
import { SeverityBadge } from './SeverityBadge';

export function EventTimeline({ logs, expandedId, onToggleExpand, ne, emptyLabel }) {
  return (
    <div className="relative pl-6">
      <div className="absolute bottom-2 left-[11px] top-2 w-px bg-gradient-to-b from-agri-200 via-slate-200 to-slate-100" aria-hidden />
      <ul className="space-y-4">
        {logs.map((log, i) => {
          const stripe = SEVERITY_STYLE[log.severity]?.stripe || SEVERITY_STYLE.info.stripe;
          const expanded = expandedId === log.id;
          return (
            <motion.li
              key={log.id}
              layout
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.02, duration: 0.2 }}
              className="relative"
            >
              <span
                className={`absolute left-[-17px] top-3 flex h-3 w-3 rounded-full border-2 border-white shadow-sm ${stripe}`}
                aria-hidden
              />
              <button
                type="button"
                data-audit-card
                onClick={() => onToggleExpand(log.id)}
                className={`w-full rounded-[16px] border bg-white p-4 text-left shadow-card transition hover:shadow-card-hover ${
                  log.isSuspicious ? 'border-red-200' : 'border-slate-100'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityBadge severity={log.severity} />
                  <time className="text-[10px] text-slate-400">{new Date(log.created_at).toLocaleString()}</time>
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-900">{log.summary}</p>
                <p className="mt-1 text-xs text-slate-500">{log.user_name || '—'}</p>
                {expanded && (
                  <p className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-600">{log.moduleLabel}</p>
                )}
              </button>
            </motion.li>
          );
        })}
      </ul>
      {logs.length === 0 && <p className="py-8 text-center text-sm text-slate-500">{emptyLabel}</p>}
    </div>
  );
}
