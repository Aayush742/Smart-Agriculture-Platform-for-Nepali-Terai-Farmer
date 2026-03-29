import { AlertTriangle, Info } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

const variantIcon = {
  critical: AlertTriangle,
  warning: AlertTriangle,
  healthy: Info,
};

/**
 * Vertical list of operational alerts with severity badges.
 */
export function AlertPanel({ title, items = [], emptyText, className = '' }) {
  return (
    <div className={`rounded-2xl border border-slate-100/90 bg-white p-5 shadow-card ${className}`}>
      {title ? <h3 className="mb-4 text-base font-semibold text-slate-900">{title}</h3> : null}
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">{emptyText}</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item, i) => {
            const v = item.severity === 'critical' ? 'critical' : item.severity === 'healthy' ? 'healthy' : 'warning';
            const Icon = variantIcon[v] || Info;
            return (
              <li
                key={item.id ?? i}
                className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-3 text-sm"
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    v === 'critical'
                      ? 'bg-red-100 text-red-700'
                      : v === 'warning'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">{item.title}</span>
                    <StatusBadge variant={v === 'healthy' ? 'healthy' : v === 'critical' ? 'critical' : 'warning'}>
                      {item.badgeLabel || v}
                    </StatusBadge>
                  </div>
                  {item.description ? <p className="mt-1 text-xs text-slate-600">{item.description}</p> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
