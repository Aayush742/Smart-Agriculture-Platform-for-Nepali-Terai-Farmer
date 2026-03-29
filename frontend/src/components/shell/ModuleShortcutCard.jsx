import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';

export function ModuleShortcutCard({ icon: Icon, title, subtitle, onClick, className = '' }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
      whileTap={{ scale: 0.99 }}
      className={`flex min-h-[100px] w-full flex-col rounded-2xl border border-slate-100/90 bg-white p-4 text-left shadow-card transition-shadow hover:border-emerald-200/80 hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-agri-600 focus-visible:ring-offset-2 ${className}`}
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-agri-600 to-agri-800 text-white shadow-sm">
        <Icon className="h-5 w-5" strokeWidth={2} aria-hidden />
      </div>
      <div className="flex flex-1 items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-base font-semibold text-slate-900">{title}</p>
          {subtitle ? <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p> : null}
        </div>
        <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" aria-hidden />
      </div>
    </motion.button>
  );
}
