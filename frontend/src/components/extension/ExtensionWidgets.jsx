import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export function ExtCard({ children, className = '', padding = 'p-5' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`rounded-2xl border border-slate-100/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06),0_8px_24px_rgba(15,23,42,0.05)] ${padding} ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function KpiCard({ icon: Icon, label, value, trend, trendLabel, tone = 'emerald' }) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-800 border-emerald-100',
    amber: 'bg-amber-50 text-amber-900 border-amber-100',
    red: 'bg-red-50 text-red-900 border-red-100',
    slate: 'bg-slate-50 text-slate-800 border-slate-100',
    violet: 'bg-violet-50 text-violet-900 border-violet-100',
  };
  const TrendIcon = trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : Minus;
  const trendColor = trend > 0 ? 'text-red-600' : trend < 0 ? 'text-emerald-600' : 'text-slate-400';
  return (
    <ExtCard padding="p-4 sm:p-5" className="relative overflow-hidden">
      <div className={`mb-3 inline-flex rounded-xl border p-2 ${tones[tone]}`}>
        <Icon className="h-5 w-5" aria-hidden />
      </div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
      <div className={`mt-2 flex items-center gap-1 text-xs font-semibold ${trendColor}`}>
        <TrendIcon className="h-3.5 w-3.5" aria-hidden />
        {trendLabel}
      </div>
    </ExtCard>
  );
}

export function SeverityBadge({ severity }) {
  const s = String(severity || '').toLowerCase();
  const map = {
    critical: 'bg-red-100 text-red-800 border-red-200',
    high: 'bg-orange-100 text-orange-900 border-orange-200',
    medium: 'bg-amber-100 text-amber-900 border-amber-200',
    low: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  };
  return (
    <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${map[s] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
      {severity || '—'}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const p = String(priority || 'p2').toLowerCase();
  const map = {
    p1: 'bg-red-600 text-white',
    p2: 'bg-amber-500 text-white',
    p3: 'bg-slate-400 text-white',
  };
  return <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${map[p] || map.p3}`}>{priority}</span>;
}
