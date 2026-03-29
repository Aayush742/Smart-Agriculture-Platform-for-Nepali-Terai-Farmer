import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bell,
  TrendingUp,
  TrendingDown,
  Droplets,
  Wind,
  ThermometerSun,
  CloudRain,
  Camera,
  ArrowRight,
  WifiOff,
  Loader2,
  ShoppingCart,
  Sprout,
  Users,
  ShieldCheck,
  FileText,
  Droplet,
  Bug,
  FlaskConical,
  MapPin,
  CalendarDays,
  ChevronRight,
  Activity,
  Leaf,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../contexts/LanguageContext';
import { t, getLocalizedCommodity } from '../utils/translations';
import useOnlineStatus from '../hooks/useOnlineStatus';
import { getMarketPrices } from '../services/agriService';
import { getCurrentWeather, getForecast } from '../services/weatherService';
import api, { API_URL } from '../services/api';
import { mapDistrictToCoordinates } from '../utils/districtCoordinates';
import { weatherCodeToText } from '../utils/weatherCodeMap';
import LanguageToggle from '../components/LanguageToggle';
import { DashboardCard } from '../components/dashboard/DashboardCard';
import { FarmerMobileNav } from '../components/dashboard/FarmerMobileNav';

function resolveImageUrl(path) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  let cleanPath = path;
  if (!path.startsWith('/') && !path.startsWith('uploads/')) cleanPath = `/uploads/${path}`;
  else if (path.startsWith('uploads/')) cleanPath = `/${path}`;
  else if (path.startsWith('/') && !path.startsWith('/uploads/')) cleanPath = `/uploads${path}`;
  return `${API_URL}${cleanPath}`;
}

function MiniSparkline({ trend, className = '' }) {
  const up = trend === 'up';
  const down = trend === 'down';
  const pts = up ? '0,24 20,8 40,12 60,4 80,10' : down ? '0,6 20,18 40,10 60,20 80,14' : '0,14 20,12 40,16 60,11 80,15';
  const stroke = up ? '#dc2626' : down ? '#16a34a' : '#64748b';
  return (
    <svg className={className} viewBox="0 0 80 28" aria-hidden>
      <polyline fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
}

function SectionSkeleton() {
  return (
    <div className="animate-pulse space-y-3 rounded-2xl border border-slate-100 bg-white p-6 shadow-card">
      <div className="h-4 w-1/3 rounded bg-slate-200" />
      <div className="h-24 rounded-xl bg-slate-100" />
    </div>
  );
}

const Dashboard = () => {
  const isOnline = useOnlineStatus();
  const { user } = useAuth();
  const { language } = useLanguage();
  const ne = language === 'ne';

  const [marketPrices, setMarketPrices] = useState([]);
  const [weather, setWeather] = useState(null);
  const [dailyForecast, setDailyForecast] = useState([]);
  const [weatherAlerts, setWeatherAlerts] = useState([]);
  const [weatherError, setWeatherError] = useState('');
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [forecastLoading, setForecastLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [locationLabel, setLocationLabel] = useState('Nepali Terai');
  const [showLocationPrompt, setShowLocationPrompt] = useState(false);
  const [resolvedLocation, setResolvedLocation] = useState({ lat: 26.4833, lon: 87.2833, source: 'fallback' });
  const [notifications, setNotifications] = useState([]);
  const [diseaseCases, setDiseaseCases] = useState([]);

  const firstName = user?.name?.split(' ')[0] || (ne ? 'किसान' : 'Farmer');

  const resolveLocationFromLocalUser = () => {
    try {
      const raw = localStorage.getItem('agri_user');
      if (!raw) return null;
      const stored = JSON.parse(raw);
      const details = stored?.profile?.location_details || stored?.location_details || null;
      if (!details || typeof details !== 'object') return null;
      const district = details?.district || '';
      const lat = Number(details?.lat);
      const lon = Number(details?.lon);
      if (Number.isFinite(lat) && Number.isFinite(lon) && lat !== 0 && lon !== 0) {
        return { lat, lon, label: district || 'Saved Location', showPrompt: false, source: 'local_register_location' };
      }
      const districtCoords = mapDistrictToCoordinates(district);
      if (districtCoords) {
        return { lat: districtCoords.lat, lon: districtCoords.lon, label: districtCoords.name, showPrompt: false, source: 'local_district' };
      }
      if (district) {
        return { lat: 26.4833, lon: 87.2833, label: district, showPrompt: false, source: 'local_unmapped_district' };
      }
      return null;
    } catch {
      return null;
    }
  };

  const resolveFarmerLocation = async () => {
    const fallback = { lat: 26.4833, lon: 87.2833, label: 'Biratnagar, Nepal', showPrompt: true, source: 'fallback' };
    try {
      const localResolved = resolveLocationFromLocalUser();
      if (localResolved) return localResolved;

      const profileRes = await api.get('/api/profile');
      const details = profileRes?.data?.profile?.location_details || {};
      const district = details?.district || '';
      const lat = Number(details?.lat);
      const lon = Number(details?.lon);

      if (Number.isFinite(lat) && Number.isFinite(lon) && lat !== 0 && lon !== 0) {
        return { lat, lon, label: district || 'Custom Location', showPrompt: false, source: 'profile_coordinates' };
      }

      const districtCoords = mapDistrictToCoordinates(district);
      if (districtCoords) {
        return { lat: districtCoords.lat, lon: districtCoords.lon, label: districtCoords.name, showPrompt: false, source: 'profile_district' };
      }

      if (district) {
        return { ...fallback, label: district, showPrompt: true, source: 'unmapped_district' };
      }

      return fallback;
    } catch (error) {
      console.error('Failed to resolve profile location:', error);
      const localResolved = resolveLocationFromLocalUser();
      return localResolved || fallback;
    }
  };

  const mapWeatherError = (message) => {
    if (!message) return ne ? 'मौसम सेवा उपलब्ध छैन।' : 'Weather service unavailable.';
    const lower = String(message).toLowerCase();
    if (lower.includes('location not found') || lower.includes('location not set')) {
      return ne ? 'स्थान सेट गरिएको छैन। कृपया प्रोफाइलमा स्थान अपडेट गर्नुहोस्।' : 'Location not set. Please update your profile with your location.';
    }
    if (lower.includes('service unavailable') || lower.includes('rate limit')) {
      return ne ? 'मौसम सेवा अस्थायी रूपमा उपलब्ध छैन।' : 'Service unavailable. Please retry.';
    }
    return message;
  };

  const fetchWeatherData = async (locationOverride = null) => {
    const location = locationOverride || resolvedLocation;
    setWeatherLoading(true);
    setWeatherError('');
    try {
      const weatherRes = await getCurrentWeather(location.lat, location.lon);
      const payload = weatherRes.data;
      if (payload?.success === false || payload?.error) {
        throw new Error(payload?.error || 'Weather service unavailable');
      }
      setWeather(payload);
      setWeatherAlerts(payload?.alerts || []);
      setLocationLabel(location.label || 'Nepali Terai');
    } catch (error) {
      console.error('Weather fetch failed:', error);
      const message = mapWeatherError(error?.response?.data?.error || error?.message || 'Weather service unavailable');
      setWeatherError(message);
      setWeather({ error: true, data: null });
      setWeatherAlerts([]);
    } finally {
      setWeatherLoading(false);
    }
  };

  const fetchForecastData = async (loc) => {
    setForecastLoading(true);
    try {
      const res = await getForecast(loc.lat, loc.lon);
      if (res.data?.success && Array.isArray(res.data.daily)) {
        setDailyForecast(res.data.daily);
      } else {
        setDailyForecast([]);
      }
    } catch (e) {
      console.error('Forecast fetch failed:', e);
      setDailyForecast([]);
    } finally {
      setForecastLoading(false);
    }
  };

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      try {
        const marketPromise = getMarketPrices()
          .then((res) => setMarketPrices(res.data?.slice(0, 12) || []))
          .catch((err) => console.error('Market data error:', err));

        const notifPromise = api
          .get('/api/notifications')
          .then((r) => setNotifications(Array.isArray(r.data) ? r.data : []))
          .catch(() => setNotifications([]));

        const casesPromise = api
          .get('/api/disease/my-cases')
          .then((r) => setDiseaseCases(r.data?.data || []))
          .catch(() => setDiseaseCases([]));

        const location = await resolveFarmerLocation();
        setResolvedLocation(location);
        setLocationLabel(location.label || 'Nepali Terai');
        setShowLocationPrompt(!!location.showPrompt);

        await Promise.all([marketPromise, notifPromise, casesPromise, fetchWeatherData(location), fetchForecastData(location)]);
      } catch (err) {
        console.error('Failed to fetch dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    run();
  }, []);

  const todayStr = new Date().toLocaleDateString(ne ? 'ne-NP' : 'en-GB', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const wd = weather?.data;
  const humidity = wd?.relative_humidity;
  const rainChance = wd?.precipitation_probability ?? (dailyForecast[0]?.precipitation_mm != null ? Math.min(100, Math.round(Number(dailyForecast[0].precipitation_mm) * 12)) : null);

  const casesThisWeek = useMemo(() => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return diseaseCases.filter((c) => new Date(c.created_at).getTime() >= weekAgo).length;
  }, [diseaseCases]);

  const unreadCount = useMemo(() => notifications.filter((n) => n.status === 'unread').length, [notifications]);

  const healthScore = useMemo(() => {
    let s = 88;
    s -= Math.min(24, weatherAlerts.length * 8);
    s -= Math.min(15, casesThisWeek * 5);
    if (weather?.error) s -= 6;
    return Math.max(58, Math.min(98, Math.round(s)));
  }, [weatherAlerts.length, casesThisWeek, weather?.error]);

  const irrigationHint = useMemo(() => {
    const p = dailyForecast[0]?.precipitation_mm;
    if (p != null && Number(p) > 8) return ne ? 'आज वर्षा प्रबल: सिँचाइ स्थगित गर्नुहोस्।' : 'Heavy rain expected: delay irrigation today.';
    if (rainChance != null && rainChance > 60) return ne ? 'वर्षाको सम्भावना: सिँचाइ कम गर्नुहोस्।' : 'Rain likely: reduce irrigation.';
    return ne ? 'सुख्खा अवधि: हल्का सिँचाइ सुझाइएको छ।' : 'Dry window: light irrigation recommended.';
  }, [dailyForecast, rainChance, ne]);

  const soilHint = ne ? 'तराई माटो: राम्रो जल निकास र जैविक मल कायम राख्नुहोस्।' : 'Terai soils: maintain drainage and organic matter.';

  const sprayHint = useMemo(() => {
    if (humidity != null && humidity > 80) return ne ? 'उच्च आद्रता: फंगिसाइड छर्काइ पछि सुकाउन दिनुहोस्।' : 'High humidity: allow leaves to dry after spray.';
    return ne ? 'बिहान छिटो वा साँझ छर्काइ उपयुक्त।' : 'Early morning or evening spray timing is ideal.';
  }, [humidity, ne]);

  const pestRisk = useMemo(() => {
    const t = wd?.temperature;
    if (t == null) return ne ? 'मध्यम' : 'Moderate';
    if (t > 28 && humidity != null && humidity > 70) return ne ? 'बढ्दो' : 'Elevated';
    if (t < 18) return ne ? 'कम' : 'Low';
    return ne ? 'मध्यम' : 'Moderate';
  }, [wd?.temperature, humidity, ne]);

  const top5Market = marketPrices.slice(0, 5);
  const hotCrop = top5Market[0];

  const smartAlerts = useMemo(() => {
    const list = [];
    weatherAlerts.slice(0, 2).forEach((a) => {
      list.push({ level: 'urgent', text: a.message });
    });
    const rainMm = dailyForecast[0]?.precipitation_mm;
    if (rainMm != null && Number(rainMm) > 10) {
      list.push({
        level: 'warning',
        text: ne ? 'भारी वर्षाको सम्भावना — खेत जलजमाव जाँच गर्नुहोस्।' : 'Heavy rain risk — check field drainage.',
      });
    }
    if (humidity != null && humidity > 82 && wd?.temperature > 26) {
      list.push({
        level: 'warning',
        text: ne ? 'च्याँग्रा/फंगस जोखिम बढेको हुन सक्छ।' : 'Fungal / blast risk may be elevated in warm humid air.',
      });
    }
    list.push({ level: 'safe', text: irrigationHint });
    list.push({
      level: 'warning',
      text: ne ? 'कीटनाशक छर्काइ पछि २४–४८ घण्टा वर्षा हेर्नुहोस्।' : 'Plan pesticide timing around next 24–48h rainfall.',
    });
    return list.slice(0, 6);
  }, [weatherAlerts, dailyForecast, humidity, wd?.temperature, irrigationHint, ne]);

  const alertStyles = {
    urgent: 'border-red-200 bg-red-50 text-red-900',
    warning: 'border-amber-200 bg-amber-50 text-amber-950',
    safe: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  };

  const secondaryActions = [
    {
      to: '/market',
      icon: TrendingUp,
      title: ne ? 'बजार भाउ' : 'Market rates',
      sub: ne ? 'आजको खरिद मूल्य' : 'Today’s buying prices',
      color: 'bg-amber-50 text-amber-700',
    },
    {
      to: '/irrigation',
      icon: Droplets,
      title: ne ? 'स्मार्ट सिँचाइ' : 'Smart irrigation',
      sub: ne ? 'सिँचाइ सुझाव' : 'Water recommendations',
      color: 'bg-sky-50 text-sky-700',
    },
    {
      to: '/disease',
      icon: Leaf,
      title: ne ? 'बाली सल्लाह' : 'Crop advisory',
      sub: ne ? 'लक्षण अनुसार रोग' : 'Symptom-based guidance',
      color: 'bg-agri-50 text-agri-800',
    },
    {
      to: '/shop',
      icon: ShoppingCart,
      title: ne ? 'सामग्री किन्नुहोस्' : 'Buy supplies',
      sub: ne ? 'बीउ, मल, उपकरण' : 'Seed, fertilizer, tools',
      color: 'bg-violet-50 text-violet-700',
    },
    {
      to: '/disease',
      icon: Users,
      title: ne ? 'विशेषज्ञ परामर्श' : 'Expert consultation',
      sub: ne ? 'प्राविधिकसँग जोड्नुहोस्' : 'Connect with extension',
      color: 'bg-teal-50 text-teal-800',
    },
    {
      to: '/disease-history',
      icon: FileText,
      title: ne ? 'हालैका रिपोर्ट' : 'Recent reports',
      sub: ne ? 'स्क्यान र केस' : 'Scans & cases',
      color: 'bg-slate-100 text-slate-800',
    },
  ];

  const insights = [
    {
      label: ne ? 'बाली स्वास्थ्य स्कोर' : 'Healthy crop score',
      value: `${healthScore}%`,
      meta: ne ? 'अनुमानित' : 'Estimated',
      icon: ShieldCheck,
    },
    {
      label: ne ? 'यस हप्ता रोग केस' : 'Disease cases (7d)',
      value: String(casesThisWeek),
      meta: ne ? 'तपाईंको खाता' : 'Your account',
      icon: Activity,
    },
    {
      label: ne ? 'नजिकको उत्पादन' : 'Top crop today',
      value: hotCrop ? getLocalizedCommodity(hotCrop.commodity_name, language) : '—',
      meta: ne ? 'बजार' : 'Market',
      icon: Sprout,
    },
    {
      label: ne ? 'पानी सुझाव' : 'Water guidance',
      value: rainChance != null ? `${rainChance}%` : '—',
      meta: ne ? 'वर्षा सम्भावना' : 'Rain chance',
      icon: Droplet,
    },
    {
      label: ne ? 'कीट जोखिम' : 'Pest risk',
      value: pestRisk,
      meta: ne ? 'मौसम आधारित' : 'Weather-based',
      icon: Bug,
    },
    {
      label: ne ? 'मूल्य चाल' : 'Price momentum',
      value: hotCrop?.trend === 'up' ? (ne ? 'बढ्दो' : 'Rising') : hotCrop?.trend === 'down' ? (ne ? 'घट्दो' : 'Falling') : '—',
      meta: ne ? 'अनुमानित ट्रेन्ड' : 'Trend hint',
      icon: TrendingUp,
    },
  ];

  const threeDay = dailyForecast.slice(0, 3);

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/90 via-white to-slate-50 pb-28 md:pb-10">
      {!isOnline && (
        <div className="border-b border-red-100 bg-red-50 px-4 py-3 text-center text-sm font-semibold text-red-800">
          <span className="inline-flex items-center justify-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden />
            {t('dashboard.offline', language)}
          </span>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Hero top */}
        <header className="flex flex-col gap-4 border-b border-slate-100/80 pb-6 pt-5 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden />
              <time dateTime={new Date().toISOString()}>{todayStr}</time>
              <span className="text-slate-300">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-agri-600" aria-hidden />
                {locationLabel}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
              {t('dashboard.welcome', language, { name: firstName })}
            </h1>
            <p className="text-sm text-slate-600">{ne ? 'तपाईंको खेत र बजार एकै ठाउँमा।' : 'Your fields and markets in one place.'}</p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
              <span className="text-xs font-medium text-slate-500">{ne ? 'भाषा' : 'Language'}</span>
              <LanguageToggle size="sm" variant="switch" />
            </div>
            <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-900">
              <Activity className="h-4 w-4" aria-hidden />
              {ne ? 'स्वास्थ्य' : 'Health'} {healthScore}%
            </div>
            <div className="flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-900">
              <Bell className="h-4 w-4" aria-hidden />
              {unreadCount} {ne ? 'अलर्ट' : 'alerts'}
            </div>
            <Link
              to="/notifications"
              className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-agri-700 shadow-sm transition hover:border-agri-200 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-agri-600"
              aria-label={ne ? 'सूचनाहरू' : 'Notifications'}
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
            <Link
              to="/profile"
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-gradient-to-br from-agri-600 to-agri-800 text-sm font-bold text-white shadow-sm transition hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-agri-500 focus-visible:ring-offset-2"
              aria-label={ne ? 'प्रोफाइल' : 'Profile'}
            >
              {(user?.name?.[0] || 'F').toUpperCase()}
            </Link>
          </div>
        </header>

        {/* Main grid: 8 + 4 */}
        <div className="mt-8 grid grid-cols-12 gap-6 lg:gap-8">
          {/* Left column */}
          <div className="col-span-12 space-y-6 lg:col-span-8">
            {/* Disease CTA */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Link
                to="/disease"
                className="group relative block overflow-hidden rounded-3xl bg-gradient-to-br from-agri-600 via-agri-700 to-emerald-900 p-6 text-white shadow-cta transition focus:outline-none focus-visible:ring-4 focus-visible:ring-agri-400 focus-visible:ring-offset-2 md:p-8"
              >
                <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
                <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-4">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
                      <Camera className="h-7 w-7" strokeWidth={2.2} aria-hidden />
                    </span>
                    <div>
                      <h2 className="text-xl font-bold md:text-2xl">{ne ? 'बिरुवाको रोग स्क्यान' : 'Scan plant disease'}</h2>
                      <p className="mt-1 max-w-xl text-sm text-emerald-100">
                        {ne ? 'बालीको पातको फोटो अपलोड वा क्याप्चर गर्नुहोस्' : 'Upload or capture a crop leaf photo'}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-2 self-start rounded-xl bg-white/15 px-4 py-3 text-sm font-semibold backdrop-blur transition group-hover:bg-white/25">
                    {ne ? 'सुरु गर्नुहोस्' : 'Start scan'}
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </div>
              </Link>
            </motion.div>

            {/* Secondary actions */}
            <div>
              <h3 className="mb-4 text-base font-semibold text-slate-900">{ne ? 'छिटो कार्यहरू' : 'Quick actions'}</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {secondaryActions.map(({ to, icon: Icon, title, sub, color }, i) => (
                  <motion.div
                    key={to + title}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <Link
                      to={to}
                      className="block h-full rounded-2xl border border-slate-100 bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-agri-600"
                    >
                      <div className={`mb-3 inline-flex rounded-xl p-2.5 ${color}`}>
                        <Icon className="h-5 w-5" aria-hidden />
                      </div>
                      <p className="text-base font-semibold text-slate-900">{title}</p>
                      <p className="mt-0.5 line-clamp-2 text-sm text-slate-500">{sub}</p>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Insights */}
            <div>
              <h3 className="mb-4 text-base font-semibold text-slate-900">{ne ? 'अन्तर्दृष्टि' : 'Insights'}</h3>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                {insights.map(({ label, value, meta, icon: Icon }) => (
                  <DashboardCard key={label} className="p-5" hover>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
                        <p className="mt-1 text-xl font-bold text-slate-900">{value}</p>
                        <p className="mt-0.5 text-xs text-slate-400">{meta}</p>
                      </div>
                      <Icon className="h-5 w-5 shrink-0 text-agri-600 opacity-80" aria-hidden />
                    </div>
                  </DashboardCard>
                ))}
              </div>
            </div>

            {/* Bottom full width inside left flow on mobile; desktop spans full row below */}
          </div>

          {/* Right column: weather + alerts */}
          <aside className="col-span-12 space-y-6 lg:col-span-4">
            {loading || weatherLoading ? (
              <SectionSkeleton />
            ) : weather?.error ? (
              <DashboardCard className="border-amber-100 bg-amber-50/50 p-6">
                <p className="text-sm font-medium text-amber-900">{weatherError}</p>
                <button
                  type="button"
                  onClick={() => fetchWeatherData()}
                  className="mt-4 rounded-xl bg-agri-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-agri-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-agri-500"
                >
                  {t('common.retry', language)}
                </button>
              </DashboardCard>
            ) : (
              <DashboardCard className="overflow-hidden p-0" hover={false}>
                <div className="border-b border-slate-100 bg-gradient-to-br from-sky-50 to-emerald-50 p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t('dashboard.weatherTitle', language)}</p>
                      <p className="mt-1 text-base font-semibold text-slate-800">{weatherCodeToText(wd?.weathercode)}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{locationLabel}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-4xl font-bold tracking-tight text-slate-900">
                        {weatherLoading ? <Loader2 className="inline h-8 w-8 animate-spin" /> : `${wd?.temperature != null ? Math.round(wd.temperature) : '—'}°`}
                      </p>
                      <p className="text-xs text-slate-500">
                        H {wd?.temperature != null ? Math.round(wd.temperature + 2) : '—'}° · L{' '}
                        {wd?.temperature != null ? Math.round(wd.temperature - 5) : '—'}°
                      </p>
                    </div>
                  </div>
                </div>
                <div className="space-y-4 p-6">
                  {showLocationPrompt && (
                    <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                      {t('dashboard.setLocationPrompt', language)}{' '}
                      <Link to="/profile" className="font-bold underline">
                        {t('dashboard.updateProfile', language)}
                      </Link>
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
                      <Droplets className="h-4 w-4 text-sky-600" aria-hidden />
                      <div>
                        <p className="text-xs text-slate-500">{ne ? 'आद्रता' : 'Humidity'}</p>
                        <p className="font-semibold text-slate-800">{humidity != null ? `${humidity}%` : '—'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
                      <Wind className="h-4 w-4 text-slate-600" aria-hidden />
                      <div>
                        <p className="text-xs text-slate-500">{t('dashboard.wind', language)}</p>
                        <p className="font-semibold text-slate-800">{wd?.windspeed != null ? `${Math.round(wd.windspeed)} km/h` : '—'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
                      <CloudRain className="h-4 w-4 text-blue-600" aria-hidden />
                      <div>
                        <p className="text-xs text-slate-500">{ne ? 'वर्षा सम्भावना' : 'Rain chance'}</p>
                        <p className="font-semibold text-slate-800">{rainChance != null ? `${rainChance}%` : '—'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
                      <ThermometerSun className="h-4 w-4 text-orange-500" aria-hidden />
                      <div>
                        <p className="text-xs text-slate-500">{ne ? 'अवस्था' : 'Condition'}</p>
                        <p className="line-clamp-1 font-semibold text-slate-800">{weatherCodeToText(wd?.weathercode)}</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2 rounded-2xl border border-slate-100 bg-slate-50/80 p-4 text-sm">
                    <p className="flex items-start gap-2 text-slate-700">
                      <Leaf className="mt-0.5 h-4 w-4 shrink-0 text-agri-600" aria-hidden />
                      <span><span className="font-semibold text-slate-900">{ne ? 'माटो' : 'Soil'}: </span>{soilHint}</span>
                    </p>
                    <p className="flex items-start gap-2 text-slate-700">
                      <Droplets className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" aria-hidden />
                      <span><span className="font-semibold text-slate-900">{ne ? 'सिँचाइ' : 'Irrigation'}: </span>{irrigationHint}</span>
                    </p>
                    <p className="flex items-start gap-2 text-slate-700">
                      <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" aria-hidden />
                      <span><span className="font-semibold text-slate-900">{ne ? 'छर्काइ' : 'Spray'}: </span>{sprayHint}</span>
                    </p>
                    <p className="flex items-start gap-2 text-slate-700">
                      <Bug className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden />
                      <span><span className="font-semibold text-slate-900">{ne ? 'कीट जोखिम' : 'Pest risk'}: </span>{pestRisk}</span>
                    </p>
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase text-slate-500">{ne ? '३ दिन पूर्वानुमान' : '3-day outlook'}</p>
                    {forecastLoading ? (
                      <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
                    ) : threeDay.length === 0 ? (
                      <p className="text-xs text-slate-500">{ne ? 'पूर्वानुमान उपलब्ध छैन' : 'Forecast unavailable'}</p>
                    ) : (
                      <div className="flex gap-2">
                        {threeDay.map((d) => (
                          <div key={d.date} className="flex-1 rounded-xl border border-slate-100 bg-white px-2 py-3 text-center shadow-sm">
                            <p className="text-[10px] font-medium text-slate-500">
                              {new Date(d.date).toLocaleDateString(ne ? 'ne-NP' : 'en-GB', { weekday: 'short' })}
                            </p>
                            <p className="text-sm font-bold text-slate-900">
                              {d.temp_max != null ? `${Math.round(d.temp_max)}°` : '—'}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {d.temp_min != null ? `${Math.round(d.temp_min)}°` : ''}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <Link
                    to="/weather"
                    className="flex items-center justify-center gap-2 rounded-xl border border-agri-200 bg-white py-3 text-sm font-semibold text-agri-800 transition hover:bg-agri-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-agri-600"
                  >
                    {t('dashboard.fullForecast', language)}
                    <ChevronRight className="h-4 w-4" aria-hidden />
                  </Link>
                </div>
              </DashboardCard>
            )}

            <DashboardCard className="p-6" hover={false}>
              <h3 className="text-base font-semibold text-slate-900">{ne ? 'स्मार्ट अलर्ट' : 'Smart alerts'}</h3>
              <ul className="mt-4 space-y-2">
                {smartAlerts.map((a, i) => (
                  <li
                    key={i}
                    className={`rounded-xl border px-3 py-2.5 text-sm ${alertStyles[a.level]}`}
                  >
                    {a.text}
                  </li>
                ))}
              </ul>
            </DashboardCard>

            <DashboardCard className="p-6" hover={false}>
              <h3 className="text-base font-semibold text-slate-900">{ne ? 'छिटो सिफारिस' : 'Quick recommendations'}</h3>
              <p className="mt-2 text-sm text-slate-600">{irrigationHint}</p>
              <Link
                to="/irrigation"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-agri-700 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-agri-600 rounded"
              >
                {ne ? 'सिँचाइ विवरण' : 'Open irrigation'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </DashboardCard>
          </aside>
        </div>

        {/* Full width: market + recent activity */}
        <div className="mt-8 grid grid-cols-12 gap-6 lg:gap-8 pb-4">
          <section className="col-span-12 lg:col-span-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">{ne ? 'बजार ट्रेन्ड' : 'Market trends'}</h3>
              <Link to="/market" className="text-sm font-semibold text-agri-700 hover:underline">
                {ne ? 'पूरा बजार' : 'See full market'}
              </Link>
            </div>
            <DashboardCard className="overflow-hidden p-0" hover={false}>
              {loading ? (
                <div className="p-6">
                  <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
                </div>
              ) : top5Market.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">{ne ? 'कुनै मूल्य डाटा छैन' : 'No market data yet'}</p>
              ) : (
                <ul>
                  {top5Market.map((item, idx) => {
                    const trend = item.trend === 'up' ? 'up' : item.trend === 'down' ? 'down' : 'neutral';
                    const TrendIcon = item.trend === 'up' ? TrendingUp : item.trend === 'down' ? TrendingDown : Activity;
                    const trendColor = item.trend === 'up' ? 'text-red-600' : item.trend === 'down' ? 'text-emerald-600' : 'text-slate-400';
                    return (
                      <li
                        key={`${item.commodity_name}-${idx}`}
                        className="flex items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-slate-900">{getLocalizedCommodity(item.commodity_name, language)}</p>
                          <p className="text-xs text-slate-500">{item.market_name}</p>
                          <p className="mt-1 text-xs text-slate-400">
                            {item.quoted_at
                              ? (ne ? 'मिति: ' : 'Quoted: ') + new Date(item.quoted_at).toLocaleDateString()
                              : ne ? 'हिजोसँग तुलना: अनुमानित ट्रेन्ड' : 'Vs prior: trend indicator'}
                          </p>
                        </div>
                        <div className="flex w-24 shrink-0 flex-col items-end">
                          <span className="text-lg font-bold text-slate-900">Rs. {item.price_per_kg}</span>
                          <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${trendColor}`}>
                            <TrendIcon className="h-3.5 w-3.5" aria-hidden />
                            {item.trend === 'up' ? '+3%' : item.trend === 'down' ? '-2%' : '—'}
                          </span>
                        </div>
                        <MiniSparkline trend={trend} className="hidden h-8 w-20 shrink-0 sm:block" />
                      </li>
                    );
                  })}
                </ul>
              )}
            </DashboardCard>
          </section>

          <section className="col-span-12 lg:col-span-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">{ne ? 'हालैका रोग रिपोर्ट' : 'Recent disease activity'}</h3>
              <Link to="/disease-history" className="text-sm font-semibold text-agri-700 hover:underline">
                {ne ? 'सबै हेर्नुहोस्' : 'View all'}
              </Link>
            </div>
            <DashboardCard className="overflow-hidden p-0" hover={false}>
              {loading ? (
                <div className="p-6">
                  <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
                </div>
              ) : diseaseCases.length === 0 ? (
                <div className="p-8 text-center">
                  <Sprout className="mx-auto h-10 w-10 text-slate-300" />
                  <p className="mt-3 text-sm text-slate-500">
                    {ne ? 'अझै कुनै स्क्यान/केस छैन। रोग स्क्यान सुरु गर्नुहोस्।' : 'No scans or cases yet. Start a disease scan.'}
                  </p>
                  <Link
                    to="/disease"
                    className="mt-4 inline-flex rounded-xl bg-agri-700 px-4 py-2 text-sm font-semibold text-white hover:bg-agri-800"
                  >
                    {ne ? 'स्क्यान गर्नुहोस्' : 'Scan now'}
                  </Link>
                </div>
              ) : (
                <ul>
                  {diseaseCases.slice(0, 5).map((c) => {
                    const disease = c.diagnosis?.disease || c.expert_diagnosis?.disease || (ne ? 'अज्ञात' : 'Unknown');
                    const conf = c.diagnosis?.confidence ?? c.diagnosis?.confidence_pct;
                    const img = resolveImageUrl(c.image_url);
                    return (
                      <li key={c.id} className="flex gap-4 border-b border-slate-100 px-5 py-4 last:border-0">
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                          {img ? (
                            <img src={img} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                              <Sprout className="h-6 w-6" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-slate-900">{c.crop_name || (ne ? 'बाली' : 'Crop')}</p>
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                c.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {c.status === 'resolved' ? (ne ? 'समाधान' : 'Resolved') : (ne ? 'खुला' : 'Open')}
                            </span>
                          </div>
                          <p className="text-sm text-slate-700">{disease}</p>
                          {conf != null && <p className="text-xs text-slate-500">{ne ? 'विश्वास' : 'Confidence'}: {conf}%</p>}
                          <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                            {c.diagnosis?.treatment || c.resolution_notes || (ne ? 'विशेषज्ञ सल्लाह पर्खँदै' : 'Awaiting expert notes')}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">{new Date(c.created_at).toLocaleString()}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </DashboardCard>
          </section>
        </div>
      </div>

      <FarmerMobileNav language={language} />
    </div>
  );
};

export default Dashboard;
