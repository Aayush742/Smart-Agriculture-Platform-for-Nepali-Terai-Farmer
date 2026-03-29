import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { X, Menu } from 'lucide-react';

function NavItem({ active, onClick, icon: Icon, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
        active
          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/15'
          : 'text-slate-700 hover:bg-emerald-50/80 hover:text-emerald-900'
      }`}
    >
      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-agri-600'}`} strokeWidth={2} aria-hidden />
      <span className="truncate">{label}</span>
    </button>
  );
}

function itemTarget(item) {
  return item.tab ?? item.id;
}

function NavLinkItem({ to, onNavigate, icon: Icon, label }) {
  return (
    <Link
      to={to}
      onClick={onNavigate}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-700 transition-colors hover:bg-emerald-50/80 hover:text-emerald-900"
    >
      <Icon className="h-4 w-4 shrink-0 text-agri-600" strokeWidth={2} aria-hidden />
      <span className="truncate">{label}</span>
    </Link>
  );
}

/**
 * Grouped admin sidebar — sticky rounded panel matching Extension/Farmer card language.
 */
export function SidebarNav({ groups, activeTab, onSelect, quickLinksTitle, quickLinks = [], onCloseMobile }) {
  return (
    <nav className="space-y-6" aria-label="Admin sections">
      {groups.map((group) => (
        <div key={group.id || group.label}>
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">{group.label}</p>
          <div className="space-y-1">
            {group.items.map((item) => {
              const target = itemTarget(item);
              return (
                <NavItem
                  key={item.id}
                  active={activeTab === target}
                  onClick={() => {
                    onSelect(target);
                    onCloseMobile?.();
                  }}
                  icon={item.icon}
                  label={item.label}
                />
              );
            })}
          </div>
        </div>
      ))}
      {quickLinks.length > 0 && quickLinksTitle ? (
        <div>
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">{quickLinksTitle}</p>
          <div className="space-y-1">
            {quickLinks.map((item) => (
              <NavLinkItem
                key={item.to}
                to={item.to}
                onNavigate={onCloseMobile}
                icon={item.icon}
                label={item.label}
              />
            ))}
          </div>
        </div>
      ) : null}
    </nav>
  );
}

export function AdminSidebarDrawer({ open, onClose, children }) {
  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.button
            type="button"
            aria-label="Close menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[140] bg-slate-900/40 backdrop-blur-sm lg:hidden"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="fixed bottom-0 left-0 top-0 z-[150] w-[min(280px,88vw)] overflow-y-auto border-r border-slate-100 bg-white p-4 shadow-xl lg:hidden"
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">Menu</span>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {children}
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  );
}

export function SidebarShell({ children, onOpenMobile }) {
  return (
    <>
      <aside className="sticky top-[4.5rem] hidden h-[calc(100dvh-5.5rem)] w-64 shrink-0 overflow-y-auto rounded-2xl border border-slate-100/90 bg-white p-4 shadow-card lg:block">
        {children}
      </aside>
      <div className="mb-4 flex lg:hidden">
        <button
          type="button"
          onClick={onOpenMobile}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm"
        >
          <Menu className="h-4 w-4" />
          Sections
        </button>
      </div>
    </>
  );
}
