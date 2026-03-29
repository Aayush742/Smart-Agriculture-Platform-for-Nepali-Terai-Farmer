import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Sprout, TrendingUp, ShoppingBag, Cloud } from 'lucide-react';
import { motion } from 'framer-motion';

/**
 * Sticky bottom navigation — mobile-first, large tap targets.
 */
export function FarmerMobileNav({ language }) {
  const { pathname } = useLocation();
  const home = '/dashboard';
  const is = (p) => pathname === p || (p === home && pathname === '/');

  const label = (en, ne) => (language === 'ne' ? ne : en);

  const items = [
    { to: home, icon: LayoutDashboard, label: label('Home', 'घर') },
    { to: '/market', icon: TrendingUp, label: label('Market', 'बजार') },
    { to: '/disease', icon: Sprout, label: label('Scan', 'स्क्यान'), highlight: true },
    { to: '/shop', icon: ShoppingBag, label: label('Shop', 'पसल') },
    { to: '/weather', icon: Cloud, label: label('Weather', 'मौसम') },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-[100] border-t border-slate-200/90 bg-white/95 backdrop-blur-md md:hidden safe-area-pb"
      style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      aria-label={label('Main navigation', 'मुख्य नेभिगेसन')}
    >
      <ul className="mx-auto flex max-w-lg items-end justify-between gap-1 px-2 pt-2">
        {items.map(({ to, icon: Icon, label: lb, highlight }) => {
          const active = is(to);
          if (highlight) {
            return (
              <li key={to} className="relative -top-5 flex flex-1 justify-center">
                <Link
                  to={to}
                  className="flex flex-col items-center gap-1 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-agri-600 focus-visible:ring-offset-2"
                  aria-current={active ? 'page' : undefined}
                >
                  <motion.span
                    whileTap={{ scale: 0.94 }}
                    className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-agri-600 to-agri-800 text-white shadow-cta animate-pulse-soft"
                  >
                    <Icon className="h-7 w-7" strokeWidth={2.2} aria-hidden />
                  </motion.span>
                  <span className="text-[10px] font-semibold text-agri-800">{lb}</span>
                </Link>
              </li>
            );
          }
          return (
            <li key={to} className="flex flex-1 justify-center pb-2">
              <Link
                to={to}
                className={`flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-agri-600 focus-visible:ring-offset-2 ${
                  active ? 'text-agri-700' : 'text-slate-500'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-agri-600' : ''}`} strokeWidth={2} aria-hidden />
                <span>{lb}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
