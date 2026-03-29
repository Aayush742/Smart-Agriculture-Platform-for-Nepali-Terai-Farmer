import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

function MiniSparkline({ trend, className = '' }) {
  const up = trend === 'up';
  const down = trend === 'down';
  const pts = up
    ? '0,24 20,8 40,12 60,4 80,10'
    : down
      ? '0,6 20,18 40,10 60,20 80,14'
      : '0,14 20,12 40,16 60,11 80,15';
  const stroke = up ? '#dc2626' : down ? '#16a34a' : '#64748b';
  return (
    <svg className={className} viewBox="0 0 80 28" aria-hidden>
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

const toneIcon = {
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-100',
  amber: 'bg-amber-50 text-amber-900 border-amber-100',
  red: 'bg-red-50 text-red-900 border-red-100',
  slate: 'bg-slate-50 text-slate-800 border-slate-100',
  violet: 'bg-violet-50 text-violet-900 border-violet-100',
};

/**
 * Premium KPI tile — aligned with Extension KpiCard + Farmer dashboard sparkline.
 */
export function KPIStatCard({
  icon: Icon,
  label,
  value,
  deltaPercent = null,
  trend = 'flat',
  trendLabel,
  tone = 'emerald',
  className = '',
}) {
  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;
  const trendColor = trend === 'up' ? 'text-red-600' : trend === 'down' ? 'text-emerald-600' : 'text-slate-400';
  const labelDelta =
    trendLabel ||
    (deltaPercent == null
      ? '—'
      : `${deltaPercent >= 0 ? '+' : ''}${deltaPercent}% ${trend === 'up' ? 'vs prior' : trend === 'down' ? 'vs prior' : ''}`);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -2, transition: { duration: 0.2 } }}
      className={`relative overflow-hidden rounded-2xl border border-slate-100/90 bg-white p-4 shadow-card sm:p-5 ${className}`}
    >
      <div className="pointer-events-none absolute -right-2 -top-2 h-16 w-16 opacity-[0.07]">
        {Icon ? <Icon className="h-full w-full text-agri-700" aria-hidden /> : null}
      </div>
      <div className={`relative mb-3 inline-flex rounded-xl border p-2 ${toneIcon[tone] || toneIcon.emerald}`}>
        {Icon ? <Icon className="h-5 w-5" aria-hidden /> : null}
      </div>
      <p className="relative text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="relative mt-1 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
      <div className="relative mt-2 flex items-center justify-between gap-2">
        <div className={`flex items-center gap-1 text-xs font-semibold ${trendColor}`}>
          <TrendIcon className="h-3.5 w-3.5" aria-hidden />
          <span>{labelDelta}</span>
        </div>
        <MiniSparkline trend={trend} className="h-7 w-16 shrink-0 opacity-90" />
      </div>
    </motion.div>
  );
}
