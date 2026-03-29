import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import {
  Users,
  FileText,
  Search,
  X,
  MapPin,
  Phone,
  WifiOff,
  Bell,
  Shield,
  Megaphone,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  LogOut,
  User,
  ChevronDown,
  Activity,
  Flame,
  Brain,
  Radio,
  PhoneCall,
  ExternalLink,
  Stethoscope,
} from 'lucide-react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { motion, AnimatePresence } from 'framer-motion';
import useOnlineStatus from '../hooks/useOnlineStatus';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../hooks/useAuth';
import { t } from '../utils/translations';
import api, { API_URL } from '../services/api';
import LanguageToggle from '../components/LanguageToggle';
import { ExtCard, KpiCard, SeverityBadge, PriorityBadge } from '../components/extension/ExtensionWidgets';

const resolveImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  let cleanPath = path;
  if (!path.startsWith('/') && !path.startsWith('uploads/')) cleanPath = `/uploads/${path}`;
  else if (path.startsWith('uploads/')) cleanPath = `/${path}`;
  else if (path.startsWith('/') && !path.startsWith('/uploads/')) cleanPath = `/uploads${path}`;
  return `${API_URL}${cleanPath}`;
};

function parseJsonField(v) {
  if (v == null) return {};
  if (typeof v === 'object') return v;
  if (typeof v === 'string') {
    try {
      return JSON.parse(v);
    } catch {
      return {};
    }
  }
  return {};
}

function parseDiagnosis(c) {
  return parseJsonField(c?.diagnosis);
}

function parseLocation(ld) {
  const o = parseJsonField(ld);
  return {
    district: o.district || o.district_name || '',
    municipality: o.municipality || o.muni || o.metropolitan || '',
  };
}

function severityRank(s) {
  const i = ['low', 'medium', 'high', 'critical'].indexOf(String(s || '').toLowerCase());
  return i >= 0 ? i : -1;
}

function riskFromSeverity(maxRank) {
  if (maxRank >= 3) return 'high';
  if (maxRank === 2) return 'medium';
  if (maxRank >= 0) return 'low';
  return 'none';
}

function outbreakHeatColor(highestSeverity) {
  const s = String(highestSeverity || '').toLowerCase();
  if (s === 'critical' || s === 'high') return '#ef4444';
  if (s === 'medium') return '#f97316';
  if (s === 'low') return '#eab308';
  return '#22c55e';
}

const FARMER_PAGE = 10;

const ExtensionDashboard = () => {
  const isOnline = useOnlineStatus();
  const { language } = useLanguage();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const ne = language === 'ne';

  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [farmerSearch, setFarmerSearch] = useState('');
  const [farmerPage, setFarmerPage] = useState(1);

  const [allCases, setAllCases] = useState([]);
  const [loadingCases, setLoadingCases] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const [viewingFarmer, setViewingFarmer] = useState(null);
  const [farmerDetails, setFarmerDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [dashboardStats, setDashboardStats] = useState(null);
  const [riskAlerts, setRiskAlerts] = useState([]);
  const [expertNotifications, setExpertNotifications] = useState([]);
  const [outbreakRows, setOutbreakRows] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [broadcastForm, setBroadcastForm] = useState({
    district: '',
    municipality: '',
    advisoryType: 'district_notice',
    content: '',
    contentNe: '',
    urgency: 'standard',
    cropId: '',
    channelSms: true,
    channelPush: true,
  });

  const [jurisdictionDistrict, setJurisdictionDistrict] = useState('');
  const [jurisdictionMuni, setJurisdictionMuni] = useState('');

  const [caseFilters, setCaseFilters] = useState({
    crop_id: '',
    severity: '',
    district: '',
  });
  const [caseTab, setCaseTab] = useState('open');

  const [selectedCase, setSelectedCase] = useState(null);
  const [expertDiagnosis, setExpertDiagnosis] = useState({ disease: '', confidence: 100 });
  const [resolutionData, setResolutionData] = useState({ notes: '', treatment: '', prevention: '' });
  const [crops, setCrops] = useState([]);

  const [confirmModal, setConfirmModal] = useState(null);
  const [activityLog, setActivityLog] = useState([]);

  const pushActivity = useCallback((text) => {
    setActivityLog((prev) => [{ id: `${Date.now()}`, text, at: new Date() }, ...prev].slice(0, 25));
  }, []);

  const loadCore = useCallback(async () => {
    setLoadingCases(true);
    try {
      const [farmersRes, casesRes, cropsRes, statsRes, riskRes, notifRes, outRes] = await Promise.all([
        api.get('/api/expert/farmers'),
        api.get('/api/disease/cases'),
        api.get('/api/crops'),
        api.get('/api/expert/stats'),
        api.get('/api/expert/risk-alerts'),
        api.get('/api/expert/notifications'),
        api.get('/api/disease/outbreaks'),
      ]);
      setFarmers(Array.isArray(farmersRes.data) ? farmersRes.data : []);
      setAllCases(casesRes.data?.data || []);
      setCrops(Array.isArray(cropsRes.data) ? cropsRes.data : []);
      setDashboardStats(statsRes.data);
      setRiskAlerts(Array.isArray(riskRes.data) ? riskRes.data : []);
      setExpertNotifications(Array.isArray(notifRes.data) ? notifRes.data : []);
      setOutbreakRows(outRes.data?.data || []);
    } catch (err) {
      console.error('Extension load error:', err);
    } finally {
      setLoading(false);
      setLoadingCases(false);
    }
  }, []);

  useEffect(() => {
    loadCore();
  }, [loadCore, refreshKey]);

  useEffect(() => {
    const id = setInterval(() => setRefreshKey((k) => k + 1), 120000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onDoc = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('click', onDoc);
    return () => document.removeEventListener('click', onDoc);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setBroadcastOpen(false);
        setSelectedCase(null);
        setConfirmModal(null);
        setProfileOpen(false);
      }
      if (e.target?.tagName === 'INPUT' || e.target?.tagName === 'TEXTAREA' || e.target?.tagName === 'SELECT')
        return;
      if (e.key === 'b' || e.key === 'B') setBroadcastOpen(true);
      if (e.key === '/' && e.ctrlKey) {
        e.preventDefault();
        document.getElementById('ext-farmer-search')?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const districtOptions = useMemo(() => {
    const set = new Set();
    farmers.forEach((f) => {
      const { district } = parseLocation(f.location_details);
      if (district) set.add(district);
    });
    allCases.forEach((c) => {
      if (c.district) set.add(c.district);
    });
    return [...set].sort();
  }, [farmers, allCases]);

  const muniOptions = useMemo(() => {
    if (!jurisdictionDistrict) return [];
    const set = new Set();
    farmers.forEach((f) => {
      const loc = parseLocation(f.location_details);
      if (loc.district && loc.district.toLowerCase().includes(jurisdictionDistrict.toLowerCase()) && loc.municipality)
        set.add(loc.municipality);
    });
    return [...set].sort();
  }, [farmers, jurisdictionDistrict]);

  const scopedFarmerIds = useMemo(() => {
    if (!jurisdictionDistrict && !jurisdictionMuni) return null;
    const ids = new Set();
    farmers.forEach((f) => {
      const loc = parseLocation(f.location_details);
      const dOk =
        !jurisdictionDistrict ||
        (loc.district || '').toLowerCase().includes(jurisdictionDistrict.toLowerCase());
      const mOk =
        !jurisdictionMuni ||
        (loc.municipality || '').toLowerCase().includes(jurisdictionMuni.toLowerCase());
      if (dOk && mOk) ids.add(f.id);
    });
    return ids;
  }, [farmers, jurisdictionDistrict, jurisdictionMuni]);

  const scopedCases = useMemo(() => {
    if (scopedFarmerIds === null) return allCases;
    return allCases.filter((c) => scopedFarmerIds.has(c.farmer_id));
  }, [allCases, scopedFarmerIds]);

  const filteredCases = useMemo(() => {
    return scopedCases.filter((c) => {
      if (caseFilters.crop_id && String(c.crop_id) !== String(caseFilters.crop_id)) return false;
      if (caseFilters.severity && c.severity !== caseFilters.severity) return false;
      if (caseFilters.district && !(c.district || '').toLowerCase().includes(caseFilters.district.toLowerCase()))
        return false;
      if (caseTab === 'resolved') return c.status === 'resolved';
      if (caseTab === 'review') return c.status === 'open' && !c.is_expert_verified;
      return c.status === 'open';
    });
  }, [scopedCases, caseFilters, caseTab]);

  const openScoped = useMemo(() => scopedCases.filter((c) => c.status === 'open'), [scopedCases]);
  const todayStr = new Date().toDateString();

  const kpi = useMemo(() => {
    const newToday = scopedCases.filter(
      (c) => c.created_at && new Date(c.created_at).toDateString() === todayStr
    ).length;
    const clusters = outbreakRows.filter((r) => {
      if (!jurisdictionDistrict) return Number(r.case_count) >= 2;
      return (
        Number(r.case_count) >= 2 &&
        (r.district || '').toLowerCase().includes(jurisdictionDistrict.toLowerCase())
      );
    }).length;
    const farmersNeeding = new Set(
      openScoped.filter((c) => !c.is_expert_verified || parseDiagnosis(c).predictionStatus === 'uncertain').map((c) => c.farmer_id)
    ).size;
    const highRiskCrops = new Set(
      openScoped.filter((c) => ['high', 'critical'].includes(String(c.severity || '').toLowerCase())).map((c) => c.crop_name)
    ).size;
    const pendingAi = openScoped.filter(
      (c) => !c.is_expert_verified || parseDiagnosis(c).predictionStatus === 'uncertain'
    ).length;
    const trends = dashboardStats?.trends || [];
    let dayTrend = 0;
    if (trends.length >= 2) {
      const a = trends[trends.length - 2].count;
      const b = trends[trends.length - 1].count;
      dayTrend = a ? Math.round(((b - a) / a) * 100) : 0;
    }
    return {
      openEscalated: openScoped.length,
      newToday,
      clusters,
      farmersNeeding,
      highRiskCrops,
      pendingAi,
      dayTrend,
    };
  }, [scopedCases, openScoped, outbreakRows, jurisdictionDistrict, dashboardStats, todayStr]);

  const enrichedFarmers = useMemo(() => {
    return farmers.map((f) => {
      const fcases = allCases.filter((c) => c.farmer_id === f.id);
      const open = fcases.filter((c) => c.status === 'open');
      let maxR = -1;
      open.forEach((c) => {
        const r = severityRank(c.severity);
        if (r > maxR) maxR = r;
      });
      const risk = riskFromSeverity(maxR);
      const lastAt = fcases.length
        ? new Date(Math.max(...fcases.map((c) => new Date(c.created_at).getTime())))
        : null;
      const primaryCrop =
        open[0]?.crop_name || fcases[0]?.crop_name || (ne ? '—' : '—');
      const loc = parseLocation(f.location_details);
      return {
        ...f,
        _district: loc.district || '—',
        _muni: loc.municipality,
        _openCount: open.length,
        _risk: risk,
        _lastAt: lastAt,
        _primaryCrop: primaryCrop,
      };
    });
  }, [farmers, allCases, ne]);

  const filteredFarmersTable = useMemo(() => {
    let list = enrichedFarmers;
    if (scopedFarmerIds) list = list.filter((f) => scopedFarmerIds.has(f.id));
    const q = farmerSearch.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          (f.phone || '').includes(q) ||
          f._district.toLowerCase().includes(q)
      );
    }
    return list;
  }, [enrichedFarmers, farmerSearch, scopedFarmerIds]);

  const farmerTotalPages = Math.max(1, Math.ceil(filteredFarmersTable.length / FARMER_PAGE));
  const farmerSlice = filteredFarmersTable.slice((farmerPage - 1) * FARMER_PAGE, farmerPage * FARMER_PAGE);

  useEffect(() => {
    setFarmerPage(1);
  }, [farmerSearch, jurisdictionDistrict, jurisdictionMuni]);

  const districtRisk = useMemo(() => {
    const subset = jurisdictionDistrict
      ? riskAlerts.filter((a) =>
          (a.district || '').toLowerCase().includes(jurisdictionDistrict.toLowerCase())
        )
      : riskAlerts;
    if (!subset.length) return { score: 0, label: ne ? 'डाटा छैन' : 'No data', tone: 'slate' };
    const high = subset.filter((a) => a.risk === 'High').length;
    const med = subset.filter((a) => a.risk === 'Medium').length;
    const score = Math.min(100, high * 28 + med * 14 + subset.length * 4);
    let label = ne ? 'मध्यम' : 'Moderate';
    let tone = 'amber';
    if (score >= 70) {
      label = ne ? 'उच्च' : 'High';
      tone = 'red';
    } else if (score <= 25) {
      label = ne ? 'कम' : 'Low';
      tone = 'emerald';
    }
    return { score, label, tone };
  }, [riskAlerts, jurisdictionDistrict, ne]);

  const topCropsSidebar = useMemo(() => {
    const map = {};
    openScoped.forEach((c) => {
      const name = c.crop_name || 'Unknown';
      map[name] = (map[name] || 0) + 1;
    });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [openScoped]);

  const handleBroadcast = async (e) => {
    e.preventDefault();
    const { district, municipality, advisoryType, content, contentNe, urgency, cropId } = broadcastForm;
    const cropName = crops.find((c) => String(c.id) === String(cropId))?.name;
    const bodyText = ne && String(contentNe || '').trim() ? contentNe.trim() : String(content || '').trim();
    const lines = [
      `[${advisoryType.replace(/_/g, ' ')}]`,
      urgency !== 'standard' ? `[${urgency.toUpperCase()}]` : '',
      municipality ? `${ne ? 'क्षेत्र' : 'Area'}: ${municipality}` : '',
      cropName ? `${ne ? 'बाली' : 'Crop'}: ${cropName}` : '',
      bodyText,
    ].filter(Boolean);
    const body = lines.join('\n');
    try {
      await api.post('/api/expert/broadcast', {
        district,
        content: body,
        isCritical: urgency === 'critical',
      });
      setBroadcastOpen(false);
      setBroadcastForm({
        district: '',
        municipality: '',
        advisoryType: 'district_notice',
        content: '',
        contentNe: '',
        urgency: 'standard',
        cropId: '',
        channelSms: true,
        channelPush: true,
      });
      pushActivity(ne ? 'जिल्ला प्रसारण पठाइयो' : 'District broadcast sent');
      setRefreshKey((k) => k + 1);
    } catch (error) {
      console.error(error);
      alert(ne ? 'प्रसारण असफल' : 'Broadcast failed');
    }
  };

  const resolveCase = async (id) => {
    try {
      await api.patch(`/api/disease/cases/${id}/resolve`, {
        resolution_notes: resolutionData.notes,
        treatment_plan: resolutionData.treatment,
        prevention_advice: resolutionData.prevention,
      });
      setAllCases((prev) => prev.map((c) => (c.id === id ? { ...c, status: 'resolved' } : c)));
      setSelectedCase(null);
      setResolutionData({ notes: '', treatment: '', prevention: '' });
      pushActivity(ne ? `केस #${id} समाधान` : `Case #${id} resolved`);
      setRefreshKey((k) => k + 1);
    } catch (e) {
      console.error(e);
      alert(ne ? 'समाधान असफल' : 'Resolve failed');
    }
  };

  const verifyDiagnosis = async () => {
    if (!selectedCase) return;
    try {
      await api.patch(`/api/disease/cases/${selectedCase.id}/expert-diagnosis`, {
        expert_diagnosis: expertDiagnosis,
        severity: selectedCase.severity,
      });
      setAllCases((prev) =>
        prev.map((c) =>
          c.id === selectedCase.id ? { ...c, is_expert_verified: true, expert_diagnosis: expertDiagnosis } : c
        )
      );
      pushActivity(ne ? `केस #${selectedCase.id} प्रमाणित` : `Case #${selectedCase.id} verified`);
      setRefreshKey((k) => k + 1);
    } catch (e) {
      console.error(e);
      alert(ne ? 'प्रमाणित असफल' : 'Verify failed');
    }
  };

  const quickVerifyCase = async (c) => {
    const diag = parseDiagnosis(c);
    const payload = {
      disease: diag.disease || (ne ? 'प्रमाणित' : 'Verified'),
      confidence: diag.confidence ?? 100,
    };
    try {
      await api.patch(`/api/disease/cases/${c.id}/expert-diagnosis`, {
        expert_diagnosis: payload,
        severity: c.severity,
      });
      setAllCases((prev) =>
        prev.map((row) => (row.id === c.id ? { ...row, is_expert_verified: true, expert_diagnosis: payload } : row))
      );
      pushActivity(ne ? `केस #${c.id} द्रुत प्रमाणित` : `Case #${c.id} quick-verified`);
      setRefreshKey((k) => k + 1);
    } catch (e) {
      console.error(e);
      alert(ne ? 'प्रमाणित असफल' : 'Verify failed');
    }
  };

  const openCase = useCallback((c) => {
    setSelectedCase(c);
    const ex = parseJsonField(c.expert_diagnosis);
    setExpertDiagnosis(
      ex?.disease ? { disease: ex.disease, confidence: ex.confidence ?? 100 } : { disease: parseDiagnosis(c).disease || '', confidence: 100 }
    );
    setResolutionData({
      notes: c.resolution_notes || '',
      treatment: c.treatment_plan || '',
      prevention: c.prevention_advice || '',
    });
  }, []);

  /** Expert notification row shape from GET /api/expert/notifications */
  const caseFromExpertNotification = useCallback(
    (n) => {
      const existing = allCases.find((c) => Number(c.id) === Number(n.id));
      if (existing) return existing;
      const disease = n.disease_name || '';
      return {
        id: n.id,
        created_at: n.created_at,
        severity: n.severity || 'medium',
        crop_id: n.crop_id,
        crop_name: n.crop_name,
        farmer_name: n.farmer_name,
        farmer_phone: n.farmer_phone,
        status: 'open',
        diagnosis: disease ? JSON.stringify({ disease, explanation: '' }) : null,
        image_url: null,
        expert_diagnosis: null,
        is_expert_verified: false,
        resolution_notes: null,
        treatment_plan: null,
        prevention_advice: null,
      };
    },
    [allCases]
  );

  const openCaseFromNotification = useCallback(
    (n) => {
      openCase(caseFromExpertNotification(n));
      setNotifOpen(false);
      pushActivity(ne ? `केस #${n.id} (सूचना)` : `Case #${n.id} opened from alert`);
    },
    [caseFromExpertNotification, openCase, ne, pushActivity]
  );

  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    const raw = searchParams.get('caseId');
    if (!raw || loading) return;
    const cid = Number(raw);
    if (!Number.isFinite(cid)) {
      setSearchParams({}, { replace: true });
      return;
    }
    if (loadingCases) return;
    const match = allCases.find((c) => Number(c.id) === cid);
    if (match) openCase(match);
    setSearchParams({}, { replace: true });
  }, [searchParams, allCases, loading, loadingCases, setSearchParams, openCase]);

  const fetchFarmerDetails = async (farmer) => {
    setViewingFarmer(farmer);
    setLoadingDetails(true);
    try {
      const res = await api.get(`/api/expert/farmer/${farmer.id}`);
      setFarmerDetails(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const staticAlerts = useMemo(
    () => [
      ne ? 'बिरुवा ५ मा राइस ब्लास्ट फैलँदै' : 'Rice blast spreading in ward 5 (surveillance)',
      ne ? 'टमाटर ब्लाइट केस १४% बढ्यो' : 'Tomato blight cases up ~14% vs last week',
      ne ? 'भारी वर्षाको चेतावनी' : 'Severe rainfall warning — advise drainage',
      ne ? 'कीटनाशक दुरुपयोग रिपोर्ट' : 'Pesticide misuse reports — review advisories',
      ne ? 'सिँचाइ कमी जोखिम' : 'Irrigation shortage risk in dry spell',
    ],
    [ne]
  );

  const recentFromApi = useMemo(() => {
    const rows = [];
    (dashboardStats?.recentResolved || []).forEach((r) => {
      rows.push({
        id: `r-${r.id}`,
        text: ne ? `केस #${r.id} समाधान गरियो` : `Case #${r.id} marked resolved`,
        at: r.resolved_at ? new Date(r.resolved_at) : new Date(),
      });
    });
    return rows;
  }, [dashboardStats, ne]);

  const mergedActivity = useMemo(() => {
    const seen = new Set();
    const out = [];
    [...activityLog.map((a) => ({ ...a, at: a.at })), ...recentFromApi].forEach((item) => {
      const k = item.text + (item.at?.getTime?.() || '');
      if (seen.has(k)) return;
      seen.add(k);
      out.push(item);
    });
    return out.slice(0, 12);
  }, [activityLog, recentFromApi]);

  if (loading && !farmers.length) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-emerald-50/40 to-slate-50 px-4 py-10">
        <div className="mx-auto max-w-7xl space-y-4">
          <div className="h-10 w-64 animate-pulse rounded-2xl bg-white shadow" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-white shadow" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/50 via-white to-slate-50 pb-24 pt-4 md:pb-10">
      {!isOnline && (
        <div className="mx-auto mb-4 flex max-w-7xl items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          <WifiOff className="h-4 w-4 shrink-0" />
          {ne
            ? 'सिमित पहुँच: केही उपकरण इन्टरनेट चाहिन्छ'
            : 'Limited access: some tools need a connection'}
        </div>
      )}

      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-emerald-100/80 bg-white/90 shadow-sm backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {ne ? 'विस्तार अधिकृत पोर्टल' : 'Extension Officer Portal'}
            </h1>
            <p className="text-sm text-slate-600">
              {ne ? 'विशेषज्ञ निरीक्षण र परामर्श सेवा' : 'Expert Oversight & Advisory Service'}
            </p>
            <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-emerald-800">
              <Shield className="h-3.5 w-3.5" />
              {t('expert.officialAccess', language)}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 md:gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={jurisdictionDistrict}
                onChange={(e) => {
                  setJurisdictionDistrict(e.target.value);
                  setJurisdictionMuni('');
                }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 shadow-sm outline-none ring-emerald-500/20 focus:ring-2"
              >
                <option value="">{ne ? 'सबै जिल्ला' : 'All districts'}</option>
                {districtOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={jurisdictionMuni}
                onChange={(e) => setJurisdictionMuni(e.target.value)}
                disabled={!jurisdictionDistrict}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 shadow-sm outline-none ring-emerald-500/20 focus:ring-2 disabled:opacity-50"
              >
                <option value="">{ne ? 'नगरपालिका' : 'Municipality'}</option>
                {muniOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              className="relative rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm transition hover:border-emerald-200 hover:text-emerald-700"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {expertNotifications.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {expertNotifications.length}
                </span>
              )}
            </button>

            <LanguageToggle size="sm" variant="switch" />

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-emerald-200"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                  <User className="h-4 w-4" />
                </div>
                <span className="max-w-[120px] truncate">{user?.name || 'Officer'}</span>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>
              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 shadow-lg"
                  >
                    <Link
                      to="/profile"
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-emerald-50"
                      onClick={() => setProfileOpen(false)}
                    >
                      <User className="h-4 w-4" />
                      {ne ? 'प्रोफाइल' : 'Profile'}
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-700 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      {ne ? 'लगआउट' : 'Logout'}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => setRefreshKey((k) => k + 1)}
              className="rounded-xl border border-emerald-200 bg-emerald-600 p-2.5 text-white shadow-sm transition hover:bg-emerald-700"
              title={ne ? 'रिफ्रेस' : 'Refresh'}
            >
              <RefreshCw className={`h-5 w-5 ${loadingCases ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
        <p className="mx-auto max-w-7xl px-4 pb-2 text-xs text-slate-400">
          {ne ? 'किबोर्ड: B प्रसारण, Esc बन्द' : 'Shortcuts: B broadcast, Esc close panels'}
        </p>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6">
        {/* KPI row */}
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-6">
          <KpiCard
            icon={FileText}
            label={ne ? 'खुला केस' : 'Open escalated'}
            value={loadingCases ? '…' : kpi.openEscalated}
            trend={0}
            trendLabel={ne ? 'जुरिसडिक्सन फिल्टर' : 'Scoped to jurisdiction'}
            tone="emerald"
          />
          <KpiCard
            icon={Activity}
            label={ne ? 'आज नयाँ' : 'New today'}
            value={loadingCases ? '…' : kpi.newToday}
            trend={kpi.dayTrend}
            trendLabel={`${kpi.dayTrend >= 0 ? '+' : ''}${kpi.dayTrend}% ${ne ? 'प्रवृत्ति' : 'trend'}`}
            tone="slate"
          />
          <KpiCard
            icon={MapPin}
            label={ne ? 'नजिकका क्लस्टर' : 'Outbreak clusters'}
            value={loadingCases ? '…' : kpi.clusters}
            trend={0}
            trendLabel={ne ? '३० दिन' : '30-day window'}
            tone="amber"
          />
          <KpiCard
            icon={Users}
            label={ne ? 'किसान प्रतिक्रिया' : 'Farmers needing response'}
            value={loadingCases ? '…' : kpi.farmersNeeding}
            trend={0}
            trendLabel={ne ? 'खुला / अप्रमाणित' : 'Open / unverified'}
            tone="violet"
          />
          <KpiCard
            icon={Flame}
            label={ne ? 'उच्च जोखिम बाली' : 'High-risk crops'}
            value={loadingCases ? '…' : kpi.highRiskCrops}
            trend={0}
            trendLabel={ne ? 'गम्भीर केस' : 'Severe cases'}
            tone="red"
          />
          <KpiCard
            icon={Brain}
            label={ne ? 'AI प्रमाणित बाँकी' : 'Pending AI review'}
            value={loadingCases ? '…' : kpi.pendingAi}
            trend={0}
            trendLabel={ne ? 'समीक्षा' : 'Review queue'}
            tone="slate"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT 8 cols */}
          <div className="space-y-6 lg:col-span-8">
            {/* Escalated cases */}
            <ExtCard className="overflow-hidden p-0">
              <div className="sticky top-[7.5rem] z-20 border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-slate-900">
                    {ne ? 'प्रबर्द्धित केस व्यवस्थापन' : 'Escalated case management'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setBroadcastOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-red-700"
                  >
                    <Megaphone className="h-4 w-4" />
                    {ne ? 'प्रसारण' : 'Broadcast'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-3">
                  {[
                    { id: 'open', lab: ne ? 'खुला' : 'Open' },
                    { id: 'review', lab: ne ? 'समीक्षामा' : 'In review' },
                    { id: 'resolved', lab: ne ? 'समाधान' : 'Resolved' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCaseTab(tab.id)}
                      className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                        caseTab === tab.id
                          ? 'bg-emerald-600 text-white shadow'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {tab.lab}
                    </button>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <select
                    value={caseFilters.crop_id}
                    onChange={(e) => setCaseFilters((f) => ({ ...f, crop_id: e.target.value }))}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="">{ne ? 'सबै बाली' : 'All crops'}</option>
                    {crops.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={caseFilters.severity}
                    onChange={(e) => setCaseFilters((f) => ({ ...f, severity: e.target.value }))}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="">{ne ? 'गम्भीरता' : 'Severity'}</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                  <input
                    type="text"
                    placeholder={ne ? 'जिल्ला फिल्टर' : 'District filter'}
                    value={caseFilters.district}
                    onChange={(e) => setCaseFilters((f) => ({ ...f, district: e.target.value }))}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setCaseFilters({ crop_id: '', severity: '', district: '' })}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700"
                  >
                    {ne ? 'रिसेट' : 'Reset'}
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto p-5">
                {loadingCases ? (
                  <div className="space-y-3">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />
                    ))}
                  </div>
                ) : filteredCases.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 py-16 text-center text-sm text-slate-500">
                    {ne ? 'कुनै केस मेल खाँदैन' : 'No cases match filters'}
                  </div>
                ) : (
                  <table className="w-full min-w-[720px] border-separate border-spacing-y-2 text-sm">
                    <thead>
                      <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <th className="px-2 py-2">{ne ? 'केस' : 'Case'}</th>
                        <th className="px-2 py-2">{ne ? 'किसान' : 'Farmer'}</th>
                        <th className="px-2 py-2">{ne ? 'रोग' : 'Disease'}</th>
                        <th className="px-2 py-2">AI</th>
                        <th className="px-2 py-2">{ne ? 'मिति' : 'Reported'}</th>
                        <th className="px-2 py-2 text-right">{ne ? 'कार्य' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCases.map((c) => {
                        const diag = parseDiagnosis(c);
                        const pri =
                          c.severity === 'critical' ? 'p1' : c.severity === 'high' ? 'p2' : 'p3';
                        return (
                          <tr
                            key={c.id}
                            className="rounded-2xl bg-slate-50/80 shadow-sm ring-1 ring-slate-100 transition hover:bg-white hover:ring-emerald-100"
                          >
                            <td className="px-2 py-3 align-top">
                              <div className="flex flex-col gap-1">
                                <span className="font-bold text-slate-900">#{c.id}</span>
                                <div className="flex flex-wrap gap-1">
                                  <PriorityBadge priority={pri} />
                                  <SeverityBadge severity={c.severity} />
                                </div>
                              </div>
                            </td>
                            <td className="px-2 py-3 align-top">
                              <div className="font-medium text-slate-900">{c.farmer_name}</div>
                              <div className="text-xs text-slate-500">{c.district || '—'}</div>
                            </td>
                            <td className="px-2 py-3 align-top">
                              <div className="font-medium text-slate-800">{diag.disease || '—'}</div>
                              <div className="text-xs text-slate-500">{c.crop_name}</div>
                            </td>
                            <td className="px-2 py-3 align-top">
                              <span
                                className={`inline-flex rounded-lg px-2 py-0.5 text-xs font-bold ${
                                  diag.predictionStatus === 'uncertain'
                                    ? 'bg-amber-100 text-amber-900'
                                    : 'bg-emerald-100 text-emerald-900'
                                }`}
                              >
                                {diag.confidence != null ? `${diag.confidence}%` : '—'}
                              </span>
                            </td>
                            <td className="px-2 py-3 align-top text-xs text-slate-600">
                              {c.created_at ? new Date(c.created_at).toLocaleString() : '—'}
                            </td>
                            <td className="px-2 py-3 align-top text-right">
                              <div className="flex flex-wrap justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => openCase(c)}
                                  className="rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                                >
                                  {ne ? 'खोल्नु' : 'Open'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => quickVerifyCase(c)}
                                  className="rounded-lg border border-emerald-200 px-2 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                                >
                                  {ne ? 'प्रमाणित' : 'Verify'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openCase(c)}
                                  className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
                                >
                                  {ne ? 'उपचार' : 'Treat'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmModal({
                                      title: ne ? 'आउटब्रेक उच्च' : 'Escalate outbreak',
                                      message: ne
                                        ? `केस #${c.id} सurveillance लगमा दर्ता गर्ने?`
                                        : `Log case #${c.id} for outbreak surveillance?`,
                                      onConfirm: () => {
                                        pushActivity(ne ? `केस #${c.id} आउटब्रेक उच्च` : `Case #${c.id} escalated for surveillance`);
                                        setConfirmModal(null);
                                      },
                                    })
                                  }
                                  className="rounded-lg border border-orange-200 px-2 py-1 text-xs font-semibold text-orange-800 hover:bg-orange-50"
                                >
                                  {ne ? 'उच्च' : 'Escalate'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmModal({
                                      title: ne ? 'विशेषज्ञ तोक्नुहोस्' : 'Assign specialist',
                                      message: ne
                                        ? 'कार्य सूचीमा राखियो (इन्टिग्रेसन पछि)।'
                                        : 'Queued for assignment (integrate with roster next).',
                                      onConfirm: () => {
                                        pushActivity(ne ? `केस #${c.id} तोक्न अनुरोध` : `Case #${c.id} assign requested`);
                                        setConfirmModal(null);
                                      },
                                    })
                                  }
                                  className="rounded-lg border border-violet-200 px-2 py-1 text-xs text-violet-800 hover:bg-violet-50"
                                >
                                  {ne ? 'तोक्नु' : 'Assign'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </ExtCard>

            {/* Heatmap + map */}
            <ExtCard>
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-slate-900">
                  {ne ? 'आउटब्रेक हिटम्याप' : 'Outbreak heatmap'}
                </h2>
                <div className="flex flex-wrap gap-2 text-xs font-medium">
                  <span className="rounded-lg bg-emerald-100 px-2 py-1 text-emerald-800">{ne ? 'सुरक्षित' : 'Safe'}</span>
                  <span className="rounded-lg bg-yellow-100 px-2 py-1 text-yellow-900">{ne ? 'मध्यम' : 'Moderate'}</span>
                  <span className="rounded-lg bg-orange-100 px-2 py-1 text-orange-900">{ne ? 'चेतावनी' : 'Warning'}</span>
                  <span className="rounded-lg bg-red-100 px-2 py-1 text-red-800">{ne ? 'आउटब्रेक' : 'Outbreak'}</span>
                </div>
              </div>
              <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {outbreakRows.slice(0, 9).map((row, idx) => (
                  <div
                    key={`${row.district}-${row.crop_name}-${idx}`}
                    className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{row.district || '—'}</span>
                      <span
                        className="h-3 w-3 shrink-0 rounded-full ring-2 ring-white"
                        style={{ background: outbreakHeatColor(row.highest_severity) }}
                      />
                    </div>
                    <div className="mt-1 text-xs text-slate-600">
                      {row.crop_name} · {row.case_count} {ne ? 'केस' : 'cases'}
                    </div>
                    <div className="mt-1 text-xs font-medium text-slate-500">
                      {ne ? 'गम्भीरता' : 'Severity'}: {row.highest_severity || '—'}
                    </div>
                  </div>
                ))}
                {outbreakRows.length === 0 && (
                  <p className="col-span-full text-sm text-slate-500">{ne ? 'कुनै क्लस्टर डाटा छैन' : 'No cluster data'}</p>
                )}
              </div>
              <div className="overflow-hidden rounded-2xl border border-slate-100" style={{ height: 280 }}>
                <MapContainer center={[27.0, 85.4]} zoom={7} style={{ height: '100%', width: '100%' }} className="z-0">
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OSM" />
                  {scopedCases
                    .filter((c) => c.latitude != null && c.longitude != null)
                    .map((c) => {
                      const sev = String(c.severity || '').toLowerCase();
                      const fill =
                        sev === 'critical' || sev === 'high'
                          ? '#ef4444'
                          : sev === 'medium'
                            ? '#f97316'
                            : sev === 'low'
                              ? '#eab308'
                              : '#22c55e';
                      return (
                        <CircleMarker
                          key={c.id}
                          center={[Number(c.latitude), Number(c.longitude)]}
                          radius={8 + severityRank(c.severity) * 3}
                          pathOptions={{ color: fill, fillColor: fill, fillOpacity: 0.45 }}
                        >
                          <Popup>
                            <strong>{c.farmer_name}</strong>
                            <br />
                            {c.crop_name}: {parseDiagnosis(c).disease}
                            <br />
                            {c.severity}
                          </Popup>
                        </CircleMarker>
                      );
                    })}
                </MapContainer>
              </div>
            </ExtCard>

            {/* Farmer directory */}
            <ExtCard>
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-lg font-semibold text-slate-900">{t('expert.farmerDirectory', language)}</h2>
                <div className="relative max-w-md flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="ext-farmer-search"
                    type="search"
                    placeholder={t('expert.searchPlaceholder', language)}
                    value={farmerSearch}
                    onChange={(e) => setFarmerSearch(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none ring-emerald-500/20 focus:ring-2"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-xs font-semibold uppercase text-slate-500">
                      <th className="pb-3">{ne ? 'किसान' : 'Farmer'}</th>
                      <th className="pb-3">{ne ? 'फोन' : 'Phone'}</th>
                      <th className="pb-3">{ne ? 'जिल्ला' : 'District'}</th>
                      <th className="pb-3">{ne ? 'बाली' : 'Crop'}</th>
                      <th className="pb-3">{ne ? 'खुला केस' : 'Open'}</th>
                      <th className="pb-3">{ne ? 'जोखिम' : 'Risk'}</th>
                      <th className="pb-3">{ne ? 'सम्पर्क' : 'Last contact'}</th>
                      <th className="pb-3 text-right">{ne ? 'कार्य' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {farmerSlice.map((f) => (
                      <tr key={f.id} className="border-b border-slate-50 transition hover:bg-emerald-50/40">
                        <td className="py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">
                              {(f.name || '?')[0]}
                            </div>
                            <span className="font-medium text-slate-900">{f.name}</span>
                          </div>
                        </td>
                        <td className="py-3 text-slate-600">{f.phone}</td>
                        <td className="py-3 text-xs text-slate-600">{f._district}</td>
                        <td className="py-3 text-xs">{f._primaryCrop}</td>
                        <td className="py-3 font-semibold text-slate-800">{f._openCount}</td>
                        <td className="py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-bold uppercase ${
                              f._risk === 'high'
                                ? 'bg-red-100 text-red-800'
                                : f._risk === 'medium'
                                  ? 'bg-amber-100 text-amber-900'
                                  : f._risk === 'low'
                                    ? 'bg-yellow-100 text-yellow-900'
                                    : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {f._risk}
                          </span>
                        </td>
                        <td className="py-3 text-xs text-slate-500">
                          {f._lastAt ? f._lastAt.toLocaleDateString() : '—'}
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex justify-end gap-1">
                            <a
                              href={`tel:${f.phone}`}
                              className="inline-flex rounded-lg border border-emerald-200 p-2 text-emerald-700 hover:bg-emerald-50"
                              aria-label="Call"
                            >
                              <PhoneCall className="h-4 w-4" />
                            </a>
                            <button
                              type="button"
                              onClick={() => fetchFarmerDetails(f)}
                              className="inline-flex rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
                            >
                              <ExternalLink className="mr-1 h-3.5 w-3.5" />
                              {ne ? 'प्रोफाइल' : 'Profile'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filteredFarmersTable.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">{t('expert.noFarmers', language)}</p>
              ) : (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                  <span>
                    {ne ? 'पृष्ठ' : 'Page'} {farmerPage} / {farmerTotalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={farmerPage <= 1}
                      onClick={() => setFarmerPage((p) => Math.max(1, p - 1))}
                      className="rounded-lg border border-slate-200 px-3 py-1 font-semibold disabled:opacity-40"
                    >
                      {ne ? 'अघिल्लो' : 'Prev'}
                    </button>
                    <button
                      type="button"
                      disabled={farmerPage >= farmerTotalPages}
                      onClick={() => setFarmerPage((p) => Math.min(farmerTotalPages, p + 1))}
                      className="rounded-lg border border-slate-200 px-3 py-1 font-semibold disabled:opacity-40"
                    >
                      {ne ? 'अर्को' : 'Next'}
                    </button>
                  </div>
                </div>
              )}
            </ExtCard>

            {/* Recent activity */}
            <ExtCard>
              <h2 className="mb-3 text-lg font-semibold text-slate-900">
                {ne ? 'हालैका कार्यहरू' : 'Recent expert actions'}
              </h2>
              <ul className="space-y-2">
                {mergedActivity.length === 0 ? (
                  <li className="text-sm text-slate-500">{ne ? 'कुनै गतिविधि छैन' : 'No recent activity'}</li>
                ) : (
                  mergedActivity.map((item) => (
                    <li
                      key={item.id || item.text}
                      className="flex items-start gap-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2 text-sm text-slate-700"
                    >
                      <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div>
                        <div>{item.text}</div>
                        {item.at && <div className="text-xs text-slate-400">{item.at.toLocaleString()}</div>}
                      </div>
                    </li>
                  ))
                )}
              </ul>
            </ExtCard>
          </div>

          {/* RIGHT 4 cols */}
          <div className="space-y-6 lg:col-span-4">
            <ExtCard>
              <h2 className="mb-3 text-base font-semibold text-slate-900">
                {ne ? 'द्रुत विश्लेषण' : 'Quick analytics'}
              </h2>
              <div className="space-y-3 text-sm text-slate-600">
                <div className="flex justify-between rounded-xl bg-slate-50 px-3 py-2">
                  <span>{ne ? 'कुल किसान' : 'Total farmers'}</span>
                  <span className="font-bold text-slate-900">{dashboardStats?.summary?.total_farmers ?? '—'}</span>
                </div>
                <div className="flex justify-between rounded-xl bg-slate-50 px-3 py-2">
                  <span>{ne ? 'खुला (सिस्टम)' : 'Open (system)'}</span>
                  <span className="font-bold text-slate-900">{dashboardStats?.summary?.open_cases ?? '—'}</span>
                </div>
                <div className="flex justify-between rounded-xl bg-slate-50 px-3 py-2">
                  <span>{ne ? 'प्रमाणित' : 'Verified'}</span>
                  <span className="font-bold text-slate-900">{dashboardStats?.summary?.verified_cases ?? '—'}</span>
                </div>
              </div>
              <div className="mt-4 h-32 rounded-xl border border-slate-100 bg-white p-2">
                <p className="mb-2 text-xs font-semibold uppercase text-slate-500">{ne ? '७ दिन प्रवृत्ति' : '7-day trend'}</p>
                <div className="flex h-20 items-end gap-1">
                  {(dashboardStats?.trends || []).map((tr, i) => {
                    const max = Math.max(...(dashboardStats?.trends || []).map((x) => x.count), 1);
                    return (
                      <div key={i} className="flex flex-1 flex-col items-center gap-1">
                        <div
                          className="w-full rounded-t bg-emerald-500"
                          style={{ height: `${(tr.count / max) * 100}%`, minHeight: tr.count ? 4 : 0 }}
                        />
                        <span className="text-[9px] text-slate-400">{String(tr.date).slice(5)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </ExtCard>

            <ExtCard className="border-l-4 border-red-500">
              <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                {ne ? 'तत्काल चेतावनी' : 'Urgent alerts'}
              </h2>
              <ul className="space-y-2">
                {staticAlerts.map((a, i) => (
                  <li key={i} className="rounded-xl bg-red-50/80 px-3 py-2 text-sm text-red-950">
                    {a}
                  </li>
                ))}
              </ul>
            </ExtCard>

            <ExtCard>
              <h2 className="mb-3 text-base font-semibold text-slate-900">
                {ne ? 'प्रसारण केन्द्र' : 'Broadcast center'}
              </h2>
              <p className="mb-3 text-xs text-slate-500">
                {ne
                  ? 'जिल्ला सूचना, बाली सल्लाह, मौसम — B थिच्नुहोस्'
                  : 'District notices, crop advisories — press B'}
              </p>
              <button
                type="button"
                onClick={() => setBroadcastOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-3 text-sm font-bold text-white shadow-md transition hover:bg-red-700"
              >
                <Radio className="h-4 w-4" />
                {ne ? 'नयाँ सूचना' : 'New advisory'}
              </button>
            </ExtCard>

            <ExtCard>
              <h2 className="mb-3 text-base font-semibold text-slate-900">
                {ne ? 'प्रभावित बाली' : 'Top affected crops'}
              </h2>
              <ul className="space-y-2">
                {topCropsSidebar.length === 0 ? (
                  <li className="text-sm text-slate-500">{ne ? 'डाटा छैन' : 'No open cases'}</li>
                ) : (
                  topCropsSidebar.map(([name, cnt]) => (
                    <li key={name} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                      <span className="font-medium text-slate-800">{name}</span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">{cnt}</span>
                    </li>
                  ))
                )}
              </ul>
            </ExtCard>

            <ExtCard>
              <h2 className="mb-3 text-base font-semibold text-slate-900">
                {ne ? 'जिल्ला जोखिम स्कोर' : 'District risk score'}
              </h2>
              <div
                className={`rounded-2xl border px-4 py-6 text-center ${
                  districtRisk.tone === 'red'
                    ? 'border-red-200 bg-red-50'
                    : districtRisk.tone === 'amber'
                      ? 'border-amber-200 bg-amber-50'
                      : districtRisk.tone === 'emerald'
                        ? 'border-emerald-200 bg-emerald-50'
                        : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="text-4xl font-black text-slate-900">{districtRisk.score}</div>
                <div className="mt-1 text-sm font-semibold text-slate-700">{districtRisk.label}</div>
                <p className="mt-2 text-xs text-slate-500">
                  {jurisdictionDistrict
                    ? `${ne ? 'फिल्टर' : 'Filtered'}: ${jurisdictionDistrict}`
                    : ne
                      ? 'सबै जिल्ला (मौसम जोखिम)'
                      : 'All districts (weather-linked)'}
                </p>
              </div>
            </ExtCard>
          </div>
        </div>
      </div>

      {/* Notifications drawer */}
      <AnimatePresence>
        {notifOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Close overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] bg-slate-900/40"
              onClick={() => setNotifOpen(false)}
            />
            <motion.aside
              initial={{ opacity: 0, x: 120 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 120 }}
              className="fixed right-0 top-0 z-[110] flex h-full w-full max-w-sm flex-col border-l border-slate-100 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
                <h3 className="text-lg font-semibold">{ne ? 'सूचनाहरू' : 'Notifications'}</h3>
                <button type="button" onClick={() => setNotifOpen(false)} className="rounded-lg p-2 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                {expertNotifications.length === 0 ? (
                  <p className="text-sm text-slate-500">{ne ? 'कुनै सूचना छैन' : 'No notifications'}</p>
                ) : (
                  <ul className="space-y-3">
                    {expertNotifications.map((n, idx) => (
                      <li key={n.id ?? idx} className="overflow-hidden rounded-2xl border border-slate-100 bg-slate-50 text-sm">
                        <button
                          type="button"
                          onClick={() => openCaseFromNotification(n)}
                          className="w-full px-3 py-3 text-left transition hover:bg-white"
                        >
                          <div className="font-semibold text-slate-900">
                            {ne ? 'खुला केस' : 'Open case'} #{n.id}
                          </div>
                          <div className="mt-0.5 text-xs font-medium text-emerald-800">
                            {n.crop_name || '—'} · {n.disease_name || (ne ? 'रोग जाँच' : 'Disease check')}
                          </div>
                          <div className="mt-1 text-xs text-slate-500">{n.farmer_name}</div>
                          <p className="mt-2 text-[11px] leading-snug text-slate-600">
                            {ne
                              ? 'थिच्नुहोस्: समस्या हेर्नुहोस्, उपचार लेख्नुहोस्, अनि समाधानमा थिच्दा किसानलाई सूचना जान्छ।'
                              : 'Tap to review the case, enter treatment below, then Resolve — the farmer gets an in-app notification.'}
                          </p>
                        </button>
                        {n.farmer_phone ? (
                          <div className="border-t border-slate-100 px-3 py-2">
                            <button
                              type="button"
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
                              onClick={(e) => {
                                e.stopPropagation();
                                const digits = String(n.farmer_phone).replace(/\D/g, '');
                                if (digits) window.location.href = `tel:${digits}`;
                              }}
                            >
                              <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden />
                              {ne ? 'किसानलाई कल गर्नुहोस्' : 'Call farmer'} · {n.farmer_phone}
                            </button>
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmModal && (
          <>
            <motion.div
              role="presentation"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-sm"
              onClick={() => setConfirmModal(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="fixed left-1/2 top-1/2 z-[210] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl"
            >
              <h3 className="text-lg font-semibold text-slate-900">{confirmModal.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{confirmModal.message}</p>
              <div className="mt-6 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {ne ? 'रद्द' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => confirmModal.onConfirm?.()}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700"
                >
                  {ne ? 'पक्का' : 'Confirm'}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedCase && (
          <>
            <motion.div
              role="presentation"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-sm"
              onClick={() => setSelectedCase(null)}
            />
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="fixed inset-x-4 bottom-4 top-[8vh] z-[210] mx-auto flex max-h-[90vh] max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl md:inset-auto md:left-1/2 md:top-1/2 md:h-auto md:max-h-[85vh] md:w-full md:-translate-x-1/2 md:-translate-y-1/2"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {ne ? 'केस' : 'Case'} #{selectedCase.id}
                  </h3>
                  <p className="text-xs text-slate-500">{selectedCase.farmer_name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCase(null)}
                  className="rounded-lg p-2 hover:bg-slate-100"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-4 text-sm">
                {selectedCase.image_url && (
                  <img
                    src={resolveImageUrl(selectedCase.image_url)}
                    alt=""
                    className="mb-4 max-h-48 w-full rounded-xl border border-slate-100 object-cover"
                  />
                )}
                <div className="mb-4 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-slate-500">{ne ? 'बाली' : 'Crop'}</div>
                    <div className="font-semibold text-slate-900">{selectedCase.crop_name || '—'}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">{ne ? 'गम्भीरता' : 'Severity'}</div>
                    <SeverityBadge severity={selectedCase.severity} />
                  </div>
                </div>
                <div className="mb-4 grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <div className="text-[10px] font-bold uppercase text-slate-500">AI</div>
                    <div className="font-semibold text-slate-900">{parseDiagnosis(selectedCase).disease || '—'}</div>
                    <div className="mt-1 text-xs text-emerald-700">
                      {parseDiagnosis(selectedCase).confidence != null
                        ? `${parseDiagnosis(selectedCase).confidence}%`
                        : '—'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3">
                    <div className="text-[10px] font-bold uppercase text-slate-500">{ne ? 'विशेषज्ञ' : 'Expert'}</div>
                    <div className="font-semibold text-slate-900">
                      {parseJsonField(selectedCase.expert_diagnosis).disease ||
                        (selectedCase.is_expert_verified ? (ne ? 'प्रमाणित' : 'Verified') : (ne ? 'बाँकी' : 'Pending'))}
                    </div>
                  </div>
                </div>
                {parseDiagnosis(selectedCase).explanation && (
                  <p className="mb-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                    {parseDiagnosis(selectedCase).explanation}
                  </p>
                )}
                <div className="mb-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => quickVerifyCase(selectedCase)}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                  >
                    <CheckCircle className="h-3.5 w-3.5" />
                    {ne ? 'प्रमाणित' : 'Verify'}
                  </button>
                  <button
                    type="button"
                    onClick={() => document.getElementById('ext-treatment')?.focus()}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
                  >
                    <Stethoscope className="h-3.5 w-3.5" />
                    {ne ? 'उपचार' : 'Treatment'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const cid = selectedCase.id;
                      setSelectedCase(null);
                      setConfirmModal({
                        title: ne ? 'आउटब्रेक' : 'Outbreak',
                        message: ne ? 'केस surveillance मा दर्ता गरियो।' : 'Case logged for outbreak surveillance.',
                        onConfirm: () => {
                          pushActivity(ne ? `केस #${cid} उच्च` : `Case #${cid} escalated`);
                          setConfirmModal(null);
                        },
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-orange-200 px-3 py-2 text-xs font-semibold text-orange-800"
                  >
                    <Flame className="h-3.5 w-3.5" />
                    {ne ? 'उच्च' : 'Escalate'}
                  </button>
                  {selectedCase.status !== 'resolved' && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmModal({
                          title: ne ? 'समाधान' : 'Resolve case',
                          message: ne ? 'केस समाधान गर्ने?' : 'Mark this case as resolved?',
                          onConfirm: () => {
                            resolveCase(selectedCase.id);
                            setConfirmModal(null);
                          },
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white"
                    >
                      {ne ? 'समाधान' : 'Resolve'}
                    </button>
                  )}
                </div>
                <label className="mb-2 block text-xs font-bold uppercase text-slate-500">
                  {ne ? 'विशेषज्ञ निदान' : 'Expert diagnosis / override'}
                </label>
                <div className="mb-4 flex gap-2">
                  <input
                    type="text"
                    value={expertDiagnosis.disease}
                    onChange={(e) => setExpertDiagnosis({ ...expertDiagnosis, disease: e.target.value })}
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    placeholder={ne ? 'रोग नाम' : 'Disease name'}
                  />
                  <button
                    type="button"
                    onClick={verifyDiagnosis}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                  >
                    {ne ? 'बचत' : 'Save'}
                  </button>
                </div>
                <p className="mb-2 rounded-xl border border-emerald-100 bg-emerald-50/80 px-3 py-2 text-[11px] leading-relaxed text-emerald-950">
                  {ne
                    ? 'समाधान थिच्दा तपाईंको उपचार, रोकथाम र टिप्पणी किसानको सूचनामा जान्छ।'
                    : 'When you tap Resolve, your treatment, prevention, and notes are saved and the farmer receives an in-app notification.'}
                </p>
                <label className="mb-1 block text-xs text-slate-500">{ne ? 'उपचार' : 'Treatment plan'}</label>
                <textarea
                  id="ext-treatment"
                  value={resolutionData.treatment}
                  onChange={(e) => setResolutionData({ ...resolutionData, treatment: e.target.value })}
                  className="mb-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  rows={2}
                />
                <label className="mb-1 block text-xs text-slate-500">{ne ? 'रोकथाम' : 'Prevention'}</label>
                <textarea
                  value={resolutionData.prevention}
                  onChange={(e) => setResolutionData({ ...resolutionData, prevention: e.target.value })}
                  className="mb-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  rows={2}
                />
                <label className="mb-1 block text-xs text-slate-500">{ne ? 'टिप्पणी' : 'Resolution notes'}</label>
                <textarea
                  value={resolutionData.notes}
                  onChange={(e) => setResolutionData({ ...resolutionData, notes: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  rows={2}
                />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {broadcastOpen && (
          <>
            <motion.div
              role="presentation"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-sm"
              onClick={() => setBroadcastOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              className="fixed inset-x-4 bottom-4 top-[5vh] z-[210] mx-auto flex max-h-[92vh] max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl md:inset-auto md:left-1/2 md:top-1/2 md:max-h-[90vh] md:w-full md:-translate-x-1/2 md:-translate-y-1/2"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-6 w-6 text-red-600" />
                  <h3 className="text-lg font-semibold text-slate-900">
                    {ne ? 'प्रसारण केन्द्र' : 'Broadcast center'}
                  </h3>
                </div>
                <button type="button" onClick={() => setBroadcastOpen(false)} className="rounded-lg p-2 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleBroadcast} className="flex flex-1 flex-col overflow-y-auto px-5 py-4">
                <div className="grid gap-3 text-sm">
                  <div>
                    <label className="text-xs font-semibold text-slate-600">{ne ? 'प्रकार' : 'Advisory type'}</label>
                    <select
                      value={broadcastForm.advisoryType}
                      onChange={(e) => setBroadcastForm({ ...broadcastForm, advisoryType: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                    >
                      <option value="district_notice">{ne ? 'जिल्ला सूचना' : 'District notice'}</option>
                      <option value="crop_advisory">{ne ? 'बाली सल्लाह' : 'Crop-specific advisory'}</option>
                      <option value="pest_outbreak">{ne ? 'कीट/रोग' : 'Pest / disease alert'}</option>
                      <option value="weather">{ne ? 'मौसम' : 'Weather warning'}</option>
                      <option value="fertilizer">{ne ? 'मल' : 'Fertilizer recommendation'}</option>
                      <option value="irrigation">{ne ? 'सिँचाइ' : 'Irrigation advisory'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">{ne ? 'जिल्ला' : 'District'} *</label>
                    <input
                      required
                      value={broadcastForm.district}
                      onChange={(e) => setBroadcastForm({ ...broadcastForm, district: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                      placeholder="Parsa, Morang…"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">{ne ? 'नगरपालिका' : 'Municipality'}</label>
                    <input
                      value={broadcastForm.municipality}
                      onChange={(e) => setBroadcastForm({ ...broadcastForm, municipality: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">{ne ? 'बाली (वैकल्पिक)' : 'Crop (optional)'}</label>
                    <select
                      value={broadcastForm.cropId}
                      onChange={(e) => setBroadcastForm({ ...broadcastForm, cropId: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                    >
                      <option value="">{ne ? '—' : '—'}</option>
                      {crops.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">{ne ? 'तत्कालता' : 'Urgency'}</label>
                    <select
                      value={broadcastForm.urgency}
                      onChange={(e) => setBroadcastForm({ ...broadcastForm, urgency: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                    >
                      <option value="standard">{ne ? 'मानक' : 'Standard'}</option>
                      <option value="high">{ne ? 'उच्च' : 'High'}</option>
                      <option value="critical">{ne ? 'गम्भीर' : 'Critical'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">{ne ? 'सन्देश (EN)' : 'Message (EN)'}</label>
                    <textarea
                      required
                      value={broadcastForm.content}
                      onChange={(e) => setBroadcastForm({ ...broadcastForm, content: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                      rows={3}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">{ne ? 'सन्देश (NE)' : 'Message (NE) preview'}</label>
                    <textarea
                      value={broadcastForm.contentNe}
                      onChange={(e) => setBroadcastForm({ ...broadcastForm, contentNe: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                      rows={2}
                      placeholder={ne ? 'दोहोरो भाषा पूर्वावलोकन' : 'Optional Nepali body'}
                    />
                  </div>
                  <div className="flex flex-wrap gap-4 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs">
                    <label className="flex items-center gap-2 font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={broadcastForm.channelSms}
                        onChange={(e) => setBroadcastForm({ ...broadcastForm, channelSms: e.target.checked })}
                      />
                      SMS
                    </label>
                    <label className="flex items-center gap-2 font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={broadcastForm.channelPush}
                        onChange={(e) => setBroadcastForm({ ...broadcastForm, channelPush: e.target.checked })}
                      />
                      {ne ? 'एप पुश' : 'App push'}
                    </label>
                    <span className="text-slate-400">
                      {ne ? 'हाल: इन-एप सूचना' : 'Currently: in-app delivery'}
                    </span>
                  </div>
                  <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 p-3 text-xs text-slate-700">
                    <div className="font-bold text-emerald-900">{ne ? 'पूर्वावलोकन' : 'Preview'}</div>
                    <pre className="mt-2 whitespace-pre-wrap font-sans">
                      {[
                        `[${broadcastForm.advisoryType.replace(/_/g, ' ')}]`,
                        broadcastForm.urgency !== 'standard' ? `[${broadcastForm.urgency.toUpperCase()}]` : '',
                        broadcastForm.municipality ? `Area: ${broadcastForm.municipality}` : '',
                        broadcastForm.cropId
                          ? `Crop: ${crops.find((c) => String(c.id) === String(broadcastForm.cropId))?.name || ''}`
                          : '',
                        ne && broadcastForm.contentNe.trim() ? broadcastForm.contentNe.trim() : broadcastForm.content,
                      ]
                        .filter(Boolean)
                        .join('\n')}
                    </pre>
                  </div>
                </div>
                <button
                  type="submit"
                  className="mt-4 w-full rounded-xl bg-red-600 py-3 text-sm font-bold text-white shadow-md hover:bg-red-700"
                >
                  {ne ? 'पठाउनुहोस्' : 'Send broadcast'}
                </button>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {viewingFarmer && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => {
                setViewingFarmer(null);
                setFarmerDetails(null);
              }}
              className="absolute right-4 top-4 rounded-lg p-2 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-xl font-bold text-white">
                {(viewingFarmer.name || '?')[0]}
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">{viewingFarmer.name}</h3>
                <a href={`tel:${viewingFarmer.phone}`} className="flex items-center gap-1 text-sm text-emerald-700">
                  <Phone className="h-4 w-4" />
                  {viewingFarmer.phone}
                </a>
              </div>
            </div>
            {loadingDetails ? (
              <p className="mt-6 text-sm text-slate-500">{ne ? 'लोड…' : 'Loading…'}</p>
            ) : (
              <div className="mt-6 space-y-6 text-sm">
                <section>
                  <h4 className="mb-2 text-base font-semibold text-slate-900">{ne ? 'फार्म' : 'Farms'}</h4>
                  <div className="grid gap-2">
                    {farmerDetails?.farms?.map((f) => (
                      <div key={f.id} className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                        <div className="font-medium text-slate-900">{f.location_name}</div>
                        <div className="text-xs text-slate-500">
                          {f.area_size_sqm} m² · {f.crop_name}
                        </div>
                      </div>
                    ))}
                    {!farmerDetails?.farms?.length && (
                      <p className="text-xs text-slate-500">{ne ? 'कुनै फार्म छैन' : 'No farms'}</p>
                    )}
                  </div>
                </section>
                <section>
                  <h4 className="mb-2 text-base font-semibold text-slate-900">{ne ? 'स्क्यान इतिहास' : 'Disease scan history'}</h4>
                  <div className="space-y-2">
                    {farmerDetails?.scans?.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-xs"
                      >
                        <div>
                          <div className="font-medium text-slate-800">{parseDiagnosis(s).disease || 'Scan'} · {s.crop_name}</div>
                          <div className="text-slate-500">{new Date(s.created_at).toLocaleDateString()}</div>
                        </div>
                        <span
                          className={
                            s.status === 'resolved' ? 'font-bold text-emerald-600' : 'font-bold text-amber-700'
                          }
                        >
                          {s.status}
                        </span>
                      </div>
                    ))}
                    {!farmerDetails?.scans?.length && (
                      <p className="text-xs text-slate-500">{ne ? 'इतिहास छैन' : 'No scans'}</p>
                    )}
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ExtensionDashboard;
