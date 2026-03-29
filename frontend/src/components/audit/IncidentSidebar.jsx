import { motion } from 'framer-motion';
import { ShieldAlert, Globe, Users, Layers, Skull } from 'lucide-react';

export function IncidentSidebar({ incident, labels }) {
  const { topIps, topUsers, topModules, critical, threatScore, threatLabel } = incident;

  return (
    <motion.aside
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4 rounded-[18px] border border-slate-100 bg-white p-4 shadow-card lg:sticky lg:top-24"
    >
      <div className="rounded-2xl border border-agri-100 bg-gradient-to-br from-agri-50 to-white p-4">
        <p className="text-[10px] font-bold uppercase tracking-wide text-agri-800">{labels.threatScore}</p>
        <div className="mt-2 flex items-end gap-2">
          <span className="text-3xl font-black text-agri-900">{threatScore}</span>
          <span className="pb-1 text-xs font-semibold text-slate-500">/100</span>
        </div>
        <p className="mt-1 text-xs font-medium text-agri-800">{threatLabel}</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-gradient-to-r from-agri-400 to-agri-600 transition-all duration-500"
            style={{ width: `${threatScore}%` }}
          />
        </div>
      </div>

      <SideSection icon={Users} title={labels.topSuspiciousUsers} empty={labels.none}>
        {topUsers.length === 0 ? null : (
          <ul className="space-y-2">
            {topUsers.map(([name, n]) => (
              <li key={name} className="flex justify-between text-xs">
                <span className="truncate font-medium text-slate-800">{name}</span>
                <span className="shrink-0 text-slate-400">{n}</span>
              </li>
            ))}
          </ul>
        )}
      </SideSection>

      <SideSection icon={Globe} title={labels.failedIps} empty={labels.none}>
        {topIps.length === 0 ? null : (
          <ul className="space-y-2">
            {topIps.map(([ip, n]) => (
              <li key={ip} className="flex justify-between font-mono text-xs">
                <span className="truncate text-slate-800">{ip}</span>
                <span className="shrink-0 text-red-600">{n}</span>
              </li>
            ))}
          </ul>
        )}
      </SideSection>

      <SideSection icon={Layers} title={labels.affectedModules} empty={labels.none}>
        {topModules.length === 0 ? null : (
          <ul className="space-y-2">
            {topModules.map(([mod, n]) => (
              <li key={mod} className="flex justify-between text-xs">
                <span className="text-slate-800">{mod}</span>
                <span className="text-slate-400">{n}</span>
              </li>
            ))}
          </ul>
        )}
      </SideSection>

      <SideSection icon={Skull} title={labels.recentCritical} empty={labels.none}>
        {critical.length === 0 ? null : (
          <ul className="space-y-2">
            {critical.map((c) => (
              <li key={c.id} className="rounded-lg bg-red-50/80 px-2 py-1.5 text-xs text-red-950">
                <p className="font-semibold leading-tight">{c.summary}</p>
                <p className="mt-0.5 text-[10px] text-red-700/80">{new Date(c.created_at).toLocaleString()}</p>
              </li>
            ))}
          </ul>
        )}
      </SideSection>

      <p className="flex items-center gap-2 text-[10px] text-slate-400">
        <ShieldAlert className="h-3.5 w-3.5" aria-hidden />
        {labels.sidebarHint}
      </p>
    </motion.aside>
  );
}

function SideSection({ icon: Icon, title, children, empty }) {
  const isEmpty = !children;
  return (
    <div>
      <div className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-800">
        <Icon className="h-4 w-4 text-agri-600" aria-hidden />
        {title}
      </div>
      {isEmpty ? <p className="text-xs text-slate-400">{empty}</p> : children}
    </div>
  );
}
