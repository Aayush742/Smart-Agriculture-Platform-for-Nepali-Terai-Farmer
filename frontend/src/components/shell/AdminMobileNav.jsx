import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  Package,
  ShieldCheck,
  Bell,
} from 'lucide-react';

const tabs = [
  { id: 'overview', icon: LayoutDashboard, labelEn: 'Overview', labelNe: 'अवलोकन' },
  { id: 'users', icon: Users, labelEn: 'Users', labelNe: 'प्रयोगकर्ता' },
  { id: 'products', icon: ShoppingCart, labelEn: 'Shop', labelNe: 'पसल' },
  { id: 'orders', icon: Package, labelEn: 'Orders', labelNe: 'अर्डर' },
  { id: 'audit', icon: ShieldCheck, labelEn: 'Audit', labelNe: 'लग' },
  { id: 'broadcasts', icon: Bell, labelEn: 'Broadcast', labelNe: 'सूचना' },
];

/**
 * Mobile bottom nav for admin — same interaction model as FarmerMobileNav.
 */
export function AdminMobileNav({ activeTab, onTab, language }) {
  const ne = language === 'ne';
  const label = (en, n) => (ne ? n : en);

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-[100] border-t border-slate-200/90 bg-white/95 backdrop-blur-md md:hidden safe-area-pb"
      style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      aria-label={label('Admin navigation', 'प्रशासन नेभिगेसन')}
    >
      <ul className="mx-auto flex max-w-lg items-center justify-between gap-0.5 px-1 pt-2">
        {tabs.map(({ id, icon: Icon, labelEn, labelNe: n }) => {
          const active = activeTab === id;
          return (
            <li key={id} className="flex min-w-0 flex-1 justify-center">
              <button
                type="button"
                onClick={() => onTab(id)}
                className={`flex min-h-[48px] min-w-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-agri-600 ${
                  active ? 'text-agri-700' : 'text-slate-500'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <motion.span whileTap={{ scale: 0.94 }}>
                  <Icon className={`h-5 w-5 ${active ? 'text-agri-600' : ''}`} strokeWidth={2} />
                </motion.span>
                {label(labelEn, n)}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
