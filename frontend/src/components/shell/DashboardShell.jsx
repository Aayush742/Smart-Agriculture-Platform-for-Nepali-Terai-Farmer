/**
 * Shared dashboard page shell — matches Farmer / Extension outer layout.
 */
export function DashboardShell({ children, bottomNav = null, className = '' }) {
  return (
    <div className={`min-h-screen min-h-dvh bg-gradient-to-b from-emerald-50/50 via-white to-slate-50 pb-28 md:pb-10 ${className}`}>
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">{children}</div>
      {bottomNav}
    </div>
  );
}
