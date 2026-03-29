import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Home, User, Cloud, LogOut, Menu, X, ShoppingCart, Sprout, Bell, TrendingUp } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';
import useOnlineStatus from '../hooks/useOnlineStatus';
import LanguageToggle from './LanguageToggle';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { language } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const isOnline = useOnlineStatus();
  const ne = language === 'ne';

  if (!user) return null;
  if (location.pathname === '/login' || location.pathname === '/register') return null;

  const dashboardPath = user.role === 'admin' ? '/admin' : '/dashboard';
  const isAdmin = user.role === 'admin';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="top-navbar border-b border-emerald-100/80 bg-white/95 shadow-sm backdrop-blur-md">
      <div className="top-navbar-inner mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <NavLink to={dashboardPath} className="brand-link" onClick={closeMenu}>
          <img
            src="/logo.png"
            alt="Smart Agriculture Platform"
            style={{ width: 28, height: 28, objectFit: 'contain' }}
          />
          <span style={{ marginLeft: 10 }}>Smart Agri</span>
        </NavLink>

        <button
          type="button"
          className="menu-toggle"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <nav className={`top-nav-links ${menuOpen ? 'open' : ''}`}>
          <NavLink
            to={dashboardPath}
            onClick={closeMenu}
            className={({ isActive }) => {
              const adminAtRoot = isAdmin && (location.pathname === '/' || location.pathname === '/dashboard');
              return `top-nav-link ${isActive || adminAtRoot ? 'active' : ''}`;
            }}
          >
            <Home size={16} />
            {t('common.dashboard', language) || 'Dashboard'}
          </NavLink>
          {isAdmin && (
            <>
              <NavLink
                to="/market"
                onClick={closeMenu}
                className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
              >
                <TrendingUp size={16} />
                {t('common.market', language) || 'Market'}
              </NavLink>
              <NavLink
                to="/shop"
                onClick={closeMenu}
                className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
              >
                <ShoppingCart size={16} />
                {t('common.shop', language) || 'Shop'}
              </NavLink>
            </>
          )}
          <NavLink
            to="/profile"
            onClick={closeMenu}
            className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
          >
            <User size={16} />
            {t('common.profile', language) || 'Profile'}
          </NavLink>
          <NavLink
            to="/weather"
            onClick={closeMenu}
            className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
          >
            <Cloud size={16} />
            {t('common.weather', language) || 'Weather'}
          </NavLink>
          {user.role === 'farmer' && (
            <NavLink
              to="/disease"
              onClick={closeMenu}
              className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
            >
              <Sprout size={16} />
              {t('common.disease', language) || 'Disease'}
            </NavLink>
          )}
          {user.role === 'farmer' && (
            <NavLink
              to="/shop"
              onClick={closeMenu}
              className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
            >
              <ShoppingCart size={16} />
              {t('common.shop', language) || 'Shop'}
            </NavLink>
          )}
          {(isAdmin || user.role === 'extension_officer') && (
            <div className="mx-1 hidden items-center gap-2 border-l border-slate-200/80 pl-3 md:flex">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                  isOnline
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                {isOnline ? (ne ? 'लाइभ' : 'Live') : (ne ? 'अफलाइन' : 'Offline')}
              </span>
              <LanguageToggle size="sm" variant="switch" />
              <NavLink
                to="/notifications"
                onClick={closeMenu}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 shadow-sm transition hover:border-emerald-200 hover:text-agri-700"
                aria-label={t('common.notifications', language) || 'Notifications'}
              >
                <Bell className="h-4 w-4" />
              </NavLink>
              <NavLink
                to="/profile"
                onClick={closeMenu}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-agri-600 to-agri-800 text-xs font-bold text-white shadow-sm"
                title={user?.name || (isAdmin ? 'Admin' : 'User')}
              >
                {(user?.name?.[0] || (isAdmin ? 'A' : 'U')).toUpperCase()}
              </NavLink>
            </div>
          )}
          <button type="button" onClick={handleLogout} className="top-nav-link logout-link">
            <LogOut size={16} />
            {t('common.logout', language) || 'Logout'}
          </button>
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
