import { MapPin, AlertTriangle, Link2, Clock } from 'lucide-react';
import { riskNarrative, relatedEvents, sessionTimelineForUser, deviceHint } from './auditLogModel';

export function ExpandableMetadataPanel({ log, allEnriched, ne, labels }) {
  const d = log._details || {};
  const ua = deviceHint(d);
  const related = relatedEvents(log, allEnriched, 6);
  const sessions = sessionTimelineForUser(log, allEnriched, 10);

  return (
    <div className="space-y-4 border-t border-slate-100 bg-slate-50/80 px-4 py-4 sm:px-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <MetaBlock label={labels.user} value={log.user_name || (log.user_id ? `ID ${log.user_id}` : '—')} />
        <MetaBlock label={labels.device} value={ua || '—'} />
        <MetaBlock label={labels.district} value={d.district || d.location || '—'} />
        <MetaBlock label={labels.module} value={log.moduleLabel} />
      </div>

      <div className="rounded-[14px] border border-amber-200/80 bg-amber-50/60 p-3">
        <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-amber-900">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {labels.risk}
        </div>
        <p className="text-xs leading-relaxed text-amber-950/90">{riskNarrative(log, ne)}</p>
      </div>

      <div className="rounded-[14px] border border-slate-200 bg-white p-3 shadow-sm">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-700">
          <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden />
          {labels.locationMap}
        </div>
        <p className="text-xs text-slate-500">{labels.noGeo}</p>
      </div>

      {sessions.length > 0 && (
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            {labels.sessionTimeline}
          </div>
          <ul className="space-y-1.5 text-xs text-slate-600">
            {sessions.map((s) => (
              <li key={s.id} className="flex justify-between gap-2 rounded-lg bg-white/80 px-2 py-1.5 ring-1 ring-slate-100">
                <span className="truncate font-medium text-slate-800">{s.summary}</span>
                <time className="shrink-0 text-[10px] text-slate-400">{new Date(s.created_at).toLocaleString()}</time>
              </li>
            ))}
          </ul>
        </div>
      )}

      {related.length > 0 && (
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Link2 className="h-3.5 w-3.5" aria-hidden />
            {labels.related}
          </div>
          <ul className="space-y-1 text-xs text-slate-600">
            {related.map((r) => (
              <li key={r.id} className="rounded-lg bg-white/80 px-2 py-1 ring-1 ring-slate-100">
                <span className="font-medium text-slate-800">{r.summary}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(log.action === 'admin.user_role_change' || log.action === 'admin.user_delete') && (
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-[12px] border border-slate-200 bg-white p-3">
            <p className="text-[10px] font-bold uppercase text-slate-400">{labels.before}</p>
            <p className="mt-1 text-xs text-slate-700">
              {log.action === 'admin.user_role_change'
                ? ne
                  ? `प्रयोगकर्ता #${d.targetUserId ?? '—'}`
                  : `User #${d.targetUserId ?? '—'} (prior role not logged)`
                : ne
                  ? `खाता अवस्थित`
                  : `Account existed`}
            </p>
          </div>
          <div className="rounded-[12px] border border-emerald-200 bg-emerald-50/50 p-3">
            <p className="text-[10px] font-bold uppercase text-emerald-700">{labels.after}</p>
            <p className="mt-1 text-xs text-slate-800">
              {log.action === 'admin.user_role_change'
                ? d.newRole || '—'
                : ne
                  ? `हटाइयो: ${d.deletedName || d.deletedUserId || '—'}`
                  : `Removed: ${d.deletedName || d.deletedUserId || '—'}`}
            </p>
          </div>
        </div>
      )}

      <div>
        <p className="mb-1 text-xs font-semibold text-slate-600">{labels.payload}</p>
        <pre className="max-h-48 overflow-auto rounded-[12px] border border-slate-200 bg-slate-900/95 p-3 text-[11px] leading-relaxed text-emerald-100/95">
          {JSON.stringify(d, null, 2) || '{}'}
        </pre>
      </div>
    </div>
  );
}

function MetaBlock({ label, value, mono }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-0.5 text-xs text-slate-800 ${mono ? 'font-mono' : ''}`}>{value}</p>
    </div>
  );
}
