import { motion } from 'framer-motion';
import { Activity } from 'lucide-react';

export function ActivityFeed({ title, items = [], emptyText, className = '' }) {
  return (
    <div className={`rounded-2xl border border-slate-100/90 bg-white p-5 shadow-card ${className}`}>
      {title ? (
        <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
          <Activity className="h-4 w-4 text-agri-600" aria-hidden />
          {title}
        </h3>
      ) : null}
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">{emptyText}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, i) => (
            <motion.li
              key={item.id ?? i}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              className="rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5 text-sm text-slate-700"
            >
              <div className="font-medium text-slate-900">{item.title}</div>
              {item.meta ? <div className="mt-0.5 text-xs text-slate-500">{item.meta}</div> : null}
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  );
}
