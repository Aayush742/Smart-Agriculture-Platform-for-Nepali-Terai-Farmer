import { motion } from 'framer-motion';

/**
 * White SaaS-style card with hover lift.
 */
export function DashboardCard({ children, className = '', hover = true, ...props }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      whileHover={hover ? { y: -2, transition: { duration: 0.2 } } : undefined}
      className={`rounded-2xl border border-slate-100/80 bg-white shadow-card ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}
