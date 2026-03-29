import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { LanguageProvider } from './contexts/LanguageContext';
import useOnlineStatus from './hooks/useOnlineStatus';
import { useLanguage } from './contexts/LanguageContext';
import { t } from './utils/translations';
import useSyncQueue from './hooks/useSyncQueue';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';

const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ExtensionDashboard = lazy(() => import('./pages/ExtensionDashboard'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const Weather = lazy(() => import('./pages/Weather'));
const Disease = lazy(() => import('./pages/Disease'));
const Market = lazy(() => import('./pages/Market'));
const Irrigation = lazy(() => import('./pages/Irrigation'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Profile = lazy(() => import('./pages/Profile'));
const Shop = lazy(() => import('./pages/Shop'));
const Cart = lazy(() => import('./pages/Cart'));
const MyOrders = lazy(() => import('./pages/MyOrders'));
const FarmerDiseaseHistory = lazy(() => import('./pages/FarmerDiseaseHistory'));

// Custom Private Route is now handled by ProtectedRoute.jsx
// Removed local PrivateRoute definition

const DashboardSwitcher = () => {
  const { user } = useAuth();
  if (user?.role === 'admin') return <AdminPanel />;
  if (user?.role === 'extension_officer') return <ExtensionDashboard />;
  return <Dashboard />;
};

const OnlineSyncToast = () => {
  const isOnline = useOnlineStatus();
  const { language } = useLanguage();
  const { lastFlushResult, pendingCount, flushing, flushQueue } = useSyncQueue();
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (isOnline) {
      // Kick a manual flush as well (hook also auto-flushes)
      flushQueue();
      setShow(true);
      if (pendingCount > 0) {
        setMessage(
          language === 'ne'
            ? `सिङ्क हुँदैछ... (${pendingCount} बाँकी)`
            : `Syncing... (${pendingCount} pending)`
        );
      } else if (lastFlushResult?.succeeded) {
        setMessage(
          language === 'ne'
            ? `सिङ्क सम्पन्न: ${lastFlushResult.succeeded}`
            : `Sync complete: ${lastFlushResult.succeeded}`
        );
      } else {
        setMessage(t('common.onlineSync', language));
      }
      const timer = setTimeout(() => setShow(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isOnline, flushQueue, language, lastFlushResult, pendingCount]);

  if (!show || !isOnline) return null;

  return (
    <div style={{
      position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)',
      background: 'var(--primary)', color: 'white', padding: '12px 20px',
      borderRadius: '30px', display: 'flex', alignItems: 'center', gap: '10px',
      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', zIndex: 9999,
      animation: 'slideDown 0.3s ease-out'
    }}>
      <CheckCircle size={20} />
      <span style={{ fontWeight: 'bold' }}>
        {flushing ? (language === 'ne' ? 'सिङ्क हुँदैछ...' : 'Syncing...') : message}
      </span>
    </div>
  );
};

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <OnlineSyncToast />
        <Router>
          <div className="app-container">
            <Navbar />
            <Suspense fallback={<div className="agri-page" style={{ paddingTop: '40px' }}>Loading...</div>}>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                <Route path="/" element={<ProtectedRoute><DashboardSwitcher /></ProtectedRoute>} />
                <Route path="/dashboard" element={<ProtectedRoute><DashboardSwitcher /></ProtectedRoute>} />
                <Route path="/farmer-dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/weather" element={<ProtectedRoute><Weather /></ProtectedRoute>} />
                <Route path="/irrigation" element={<ProtectedRoute><Irrigation /></ProtectedRoute>} />
                <Route path="/disease" element={<ProtectedRoute><Disease /></ProtectedRoute>} />
                <Route path="/disease-history" element={<ProtectedRoute><FarmerDiseaseHistory /></ProtectedRoute>} />
                <Route path="/market" element={<ProtectedRoute><Market /></ProtectedRoute>} />
                <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

                {/* Shop Routes */}
                <Route path="/shop" element={<ProtectedRoute roles={['farmer']}><Shop /></ProtectedRoute>} />
                <Route path="/cart" element={<ProtectedRoute roles={['farmer']}><Cart /></ProtectedRoute>} />
                <Route path="/my-orders" element={<ProtectedRoute roles={['farmer']}><MyOrders /></ProtectedRoute>} />

                {/* Admin Routes */}
                <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminPanel /></ProtectedRoute>} />
              </Routes>
            </Suspense>
          </div>
        </Router>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
