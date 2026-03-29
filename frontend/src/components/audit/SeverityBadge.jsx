import { SEVERITY_STYLE } from './auditLogModel';

export function SeverityBadge({ severity, label, className = '' }) {
  const s = SEVERITY_STYLE[severity] || SEVERITY_STYLE.info;
  const text = label || s.label;
  return (
    <span
      className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${s.badge} ${className}`}
    >
      {text}
    </span>
  );
}
