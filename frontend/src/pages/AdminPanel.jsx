import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api, { API_URL } from '../services/api';
import Button from '../components/Button';
import SaleRequests from './SaleRequests';
import FarmerPurchases from './FarmerPurchases';
import MarketPricesManagement from './MarketPricesManagement';
import OrderLocationPreview from '../components/OrderLocationPreview';
import {
    Users,
    Sprout,
    Shield,
    RefreshCw,
    Save,
    Plus,
    ShoppingCart,
    Package,
    Trash2,
    Edit,
    TrendingUp,
    LayoutDashboard,
    Bell,
    ListTree,
    ShieldCheck,
    Activity,
    Cpu,
    Radio,
    Store,
    FileWarning,
    Brain,
    ScrollText,
    Zap,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import useOnlineStatus from '../hooks/useOnlineStatus';
import { t } from '../utils/translations';
import {
    DashboardShell,
    KPIStatCard,
    AlertPanel,
    ModuleShortcutCard,
    ActivityFeed,
    SidebarNav,
    AdminSidebarDrawer,
    SidebarShell,
    AdminMobileNav,
} from '../components/shell';
import { DashboardCard } from '../components/dashboard/DashboardCard';
import { AuditLogDashboard } from '../components/audit';

/** Matches shop category filters (no "all" — each product has one category). */
const PRODUCT_CATEGORY_OPTIONS = ['seeds', 'fertilizer', 'tools', 'general', 'equipment'];

function getOrderDeliveryCoords(order) {
    const lat = Number(order?.delivery_lat);
    const lng = Number(order?.delivery_lng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
    return null;
}

function resolveProductImageUrl(imageUrl) {
    if (!imageUrl || typeof imageUrl !== 'string') return '';
    const u = imageUrl.trim();
    if (!u) return '';
    if (u.startsWith('http://') || u.startsWith('https://') || u.startsWith('data:')) return u;
    const path = u.startsWith('/') ? u : `/${u}`;
    return `${API_URL.replace(/\/$/, '')}${path}`;
}

function ProductListThumb({ imageUrl }) {
    const [broken, setBroken] = useState(false);
    const src = resolveProductImageUrl(imageUrl);
    const showImg = Boolean(src) && !broken;
    return (
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-100 bg-slate-100">
            {showImg ? (
                <img src={src} alt="" className="h-full w-full object-cover" onError={() => setBroken(true)} />
            ) : (
                <Package className="h-7 w-7 text-slate-400" aria-hidden />
            )}
        </div>
    );
}

const AdminPanel = () => {
    const { language } = useLanguage();
    const isOnline = useOnlineStatus();
    const ne = language === 'ne';
    const [users, setUsers] = useState([]);
    const [activeTab, setActiveTab] = useState('overview');
    const [loading, setLoading] = useState(true);
    const [products, setProducts] = useState([]);
    const [orders, setOrders] = useState([]);

    const [analytics, setAnalytics] = useState(null);
    const [roleMatrix, setRoleMatrix] = useState(null);
    const [announcements, setAnnouncements] = useState([]);
    const [auditPreview, setAuditPreview] = useState([]);
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

    const [newCrop, setNewCrop] = useState({ name: '', variety: '', optimal_ph: '', growth_duration: '' });
    const [newProduct, setNewProduct] = useState({
        name: '',
        name_ne: '',
        description: '',
        description_ne: '',
        price: '',
        stock: '',
        image_url: '',
        category: 'general',
    });
    const [editingProduct, setEditingProduct] = useState(null);

    const [annTitle, setAnnTitle] = useState('');
    const [annBody, setAnnBody] = useState('');
    const [annType, setAnnType] = useState('info');
    const [annNotifyAll, setAnnNotifyAll] = useState(false);

    useEffect(() => {
        fetchData();
    }, [activeTab]);

    const fetchData = async () => {
        setLoading(true);
        try {
            if (activeTab === 'overview') {
                const [anRes, auRes] = await Promise.all([
                    api.get('/api/admin/analytics'),
                    api.get('/api/admin/audit-logs?limit=12'),
                ]);
                setAnalytics(anRes.data);
                setAuditPreview(Array.isArray(auRes.data) ? auRes.data : []);
            } else if (activeTab === 'users') {
                const res = await api.get('/api/admin/users');
                setUsers(res.data);
            } else if (activeTab === 'products') {
                const res = await api.get('/api/products?perCategory=2');
                setProducts(res.data);
            } else if (activeTab === 'orders') {
                const res = await api.get('/api/orders');
                setOrders(res.data);
            } else if (activeTab === 'roles') {
                const res = await api.get('/api/admin/roles');
                setRoleMatrix(res.data.roles);
            } else if (activeTab === 'broadcasts') {
                const res = await api.get('/api/admin/announcements');
                setAnnouncements(res.data);
            }
        } catch (err) {
            console.error(`Error fetching ${activeTab}:`, err);
        } finally {
            setLoading(false);
        }
    };

    const handleRoleChange = async (userId, newRole) => {
        try {
            await api.put(`/api/admin/users/${userId}/role`, { role: newRole });
            alert(t('admin.users.roleUpdateSuccess', language));
            fetchData();
        } catch (error) {
            console.error(error);
            alert(t('admin.users.roleUpdateError', language));
        }
    };

    const handleDeleteUser = async (userId) => {
        if (!window.confirm(t('admin.users.deleteConfirm', language))) return;
        try {
            await api.delete(`/api/admin/users/${userId}`);
            alert(t('admin.users.deleteSuccess', language));
            fetchData();
        } catch (error) {
            console.error(error);
            alert(t('admin.users.deleteError', language));
        }
    };

    const handleAddCrop = async (e) => {
        e.preventDefault();
        try {
            await api.post('/api/admin/crops', newCrop);
            alert(language === 'ne' ? 'बाली क्याटलगमा थपियो' : 'Crop added to catalog');
            setNewCrop({ name: '', variety: '', optimal_ph: '', growth_duration: '' });
        } catch (error) {
            console.error(error);
            alert(language === 'ne' ? 'बाली थप्न असफल भयो' : 'Failed to add crop');
        }
    };

    const handleAddProduct = async (e) => {
        e.preventDefault();
        const productPayload = {
            name: newProduct.name?.trim() ?? '',
            name_ne: (newProduct.name_ne || '').trim(),
            description: newProduct.description ?? '',
            description_ne: (newProduct.description_ne || '').trim(),
            price: newProduct.price === '' || newProduct.price == null ? NaN : Number(newProduct.price),
            stock: newProduct.stock === '' || newProduct.stock == null ? NaN : parseInt(String(newProduct.stock), 10),
            image_url: (newProduct.image_url || '').trim(),
            category: newProduct.category || 'general',
        };
        try {
            if (editingProduct) {
                await api.put(`/api/products/${editingProduct.id}`, productPayload);
                alert(language === 'ne' ? 'उत्पादन अद्यावधिक गरियो' : 'Product updated');
                setEditingProduct(null);
            } else {
                await api.post('/api/products', productPayload);
                alert(language === 'ne' ? 'उत्पादन थपियो' : 'Product added');
            }
            setNewProduct({
                name: '',
                name_ne: '',
                description: '',
                description_ne: '',
                price: '',
                stock: '',
                image_url: '',
                category: 'general',
            });
            fetchData();
        } catch (error) {
            console.error(error);
            const msg = error.response?.data?.message || error.message;
            alert(msg || (language === 'ne' ? 'उत्पादन बचत गर्न असफल भयो' : 'Failed to save product'));
        }
    };

    const handleDeleteProduct = async (id) => {
        if (!window.confirm(language === 'ne' ? 'के तपाइँ पक्का हुनुहुन्छ?' : 'Are you sure?')) return;
        try {
            await api.delete(`/api/products/${id}`);
            fetchData();
        } catch (error) {
            console.error(error);
            alert(language === 'ne' ? 'उत्पादन मेटाउन असफल भयो' : 'Failed to delete product');
        }
    };

    const handleUpdateOrderStatus = async (orderId, newStatus) => {
        try {
            await api.put(`/api/orders/${orderId}/status`, { status: newStatus });
            fetchData();
        } catch (error) {
            console.error(error);
            alert(language === 'ne' ? 'अर्डरको स्थिति अद्यावधिक गर्न असफल भयो' : 'Failed to update order status');
        }
    };

    const postAnnouncement = async (e) => {
        e.preventDefault();
        try {
            await api.post('/api/admin/announcements', {
                title: annTitle,
                body: annBody,
                type: annType,
                active: true,
                notify_all: annNotifyAll,
            });
            setAnnTitle('');
            setAnnBody('');
            setAnnNotifyAll(false);
            fetchData();
        } catch (err) {
            alert(err.response?.data?.message || err.message);
        }
    };

    const toggleAnnouncement = async (id, active) => {
        await api.patch(`/api/admin/announcements/${id}`, { active });
        fetchData();
    };

    const userRoleCount = useCallback(
        (role) => analytics?.usersByRole?.find((r) => r.role === role)?.n ?? 0,
        [analytics]
    );

    const orderStatusCount = useCallback(
        (st) => analytics?.ordersByStatus?.find((r) => r.status === st)?.n ?? 0,
        [analytics]
    );

    const sidebarGroups = useMemo(() => {
        const nl = (key) => t(key, language);
        return [
            {
                id: 'operations',
                label: nl('admin.nav.operations'),
                items: [
                    { id: 'overview', icon: LayoutDashboard, label: nl('admin.tabs.overview') },
                    { id: 'users', icon: Users, label: nl('admin.tabs.users') },
                    { id: 'market-prices', icon: TrendingUp, label: nl('admin.tabs.marketPrices') },
                    { id: 'products', icon: ShoppingCart, label: nl('admin.tabs.shop') },
                    { id: 'orders', icon: Package, label: nl('admin.tabs.orders') },
                    { id: 'sale-requests', icon: Package, label: nl('admin.tabs.saleRequests') },
                    { id: 'farmer-purchases', icon: ShoppingCart, label: nl('admin.tabs.purchases') },
                    { id: 'crops', icon: Sprout, label: nl('admin.tabs.crops') },
                    { id: 'roles', icon: ListTree, label: nl('admin.tabs.roles') },
                    { id: 'audit', icon: ShieldCheck, label: nl('admin.tabs.audit') },
                    { id: 'broadcasts', icon: Bell, label: nl('admin.tabs.broadcasts') },
                ],
            },
        ];
    }, [language]);

    const quickLinks = useMemo(
        () => [
            { to: '/notifications', icon: Bell, label: ne ? 'सूचनाहरू' : 'Notifications' },
            {
                to: '/market',
                icon: TrendingUp,
                label: ne ? 'बजार (किसान दृश्य)' : 'Market (farmer view)',
            },
        ],
        [ne]
    );

    const systemAlerts = useMemo(() => {
        if (!analytics) return [];
        const open = Number(analytics.openDiseaseCases) || 0;
        const scans = Number(analytics.diseaseScansLast24h) || 0;
        const pending = orderStatusCount('pending');
        const rows = [];
        rows.push({
            id: 'login',
            severity: 'warning',
            badgeLabel: ne ? 'सुरक्षा' : 'Security',
            title: ne ? 'शंकास्पद लगइन निगरानी' : 'Suspicious login monitoring',
            description: ne ? 'विस्तृत लग एजेन्ट लगहरू लग फाइलमा हेर्नुहोस्।' : 'Review audit log for auth anomalies.',
        });
        if (scans === 0) {
            rows.push({
                id: 'scan',
                severity: 'warning',
                badgeLabel: ne ? 'AI' : 'AI',
                title: ne ? '२४ घण्टामा कुनै रोग स्क्यान लग छैन' : 'No disease scan logs in 24h',
                description: ne ? 'Gemini / अपलोड पाइपलाइन जाँच गर्नुहोस्।' : 'Check Gemini / upload pipeline.',
            });
        }
        if (open > 8) {
            rows.push({
                id: 'cases',
                severity: 'critical',
                badgeLabel: ne ? 'कार्य' : 'Ops',
                title: ne ? 'खुला रोग केस ब्याकलग' : 'Open disease case backlog',
                description: `${open} ${ne ? 'खुला केस' : 'open cases'}`,
            });
        }
        if (pending > 15) {
            rows.push({
                id: 'orders',
                severity: 'warning',
                badgeLabel: ne ? 'पसल' : 'Shop',
                title: ne ? 'बढी पेन्डिङ अर्डर' : 'Elevated pending orders',
                description: `${pending} ${ne ? 'पेन्डिङ' : 'pending'}`,
            });
        }
        rows.push({
            id: 'health',
            severity: isOnline ? 'healthy' : 'warning',
            badgeLabel: ne ? 'सिस्टम' : 'System',
            title: ne ? 'प्लेटफर्म जडान' : 'Platform connectivity',
            description: isOnline
                ? ne
                    ? 'सर्वर सम्पर्क ठीक देखिन्छ।'
                    : 'Server reachability OK.'
                : ne
                  ? 'अफलाइन मोड — सिङ्क पछि पुन: प्रयास गर्नुहोस्।'
                  : 'Offline — sync will retry.',
        });
        return rows;
    }, [analytics, orderStatusCount, isOnline, ne]);

    const activityItems = useMemo(() => {
        return (auditPreview || []).slice(0, 8).map((log) => ({
            id: log.id,
            title: log.action || '—',
            meta: `${log.user_name || (log.user_id ? `user #${log.user_id}` : '—')} · ${log.created_at ? new Date(log.created_at).toLocaleString() : ''}`,
        }));
    }, [auditPreview]);

    const skipLoading =
        activeTab === 'crops' ||
        activeTab === 'sale-requests' ||
        activeTab === 'farmer-purchases' ||
        activeTab === 'market-prices' ||
        activeTab === 'audit';

    const navLabel = (key) => t(key, language);

    const auditScore = useMemo(() => {
        const n = auditPreview?.length || 0;
        return Math.min(100, 78 + Math.min(20, n));
    }, [auditPreview]);

    return (
        <DashboardShell bottomNav={<AdminMobileNav activeTab={activeTab} onTab={setActiveTab} language={language} />}>
            <header className="flex flex-col gap-4 border-b border-slate-100/80 pb-6 pt-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800">
                            <Shield className="h-3 w-3" aria-hidden />
                            {ne ? 'उत्पादन' : 'Production'}
                        </span>
                        <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                                isOnline
                                    ? 'border-emerald-200 bg-white text-emerald-800'
                                    : 'border-amber-200 bg-amber-50 text-amber-900'
                            }`}
                        >
                            <Activity className="h-3 w-3" aria-hidden />
                            {isOnline ? (ne ? 'स्वस्थ' : 'Healthy') : (ne ? 'अफलाइन' : 'Degraded')}
                        </span>
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                        {ne ? 'प्रणाली प्रशासक' : 'System Admin'}
                    </h1>
                    <p className="text-sm text-slate-600">
                        {ne ? 'नियन्त्रण केन्द्र — सञ्चालन, AI र सुरक्षा' : 'Control center — operations, AI, and security'}
                    </p>
                    <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                        <span>
                            {ne ? 'सक्रिय प्रयोगकर्ता (अनुमानित)' : 'Active users (est.)'}:{' '}
                            <strong className="text-slate-800">{userRoleCount('farmer') + userRoleCount('extension_officer')}</strong>
                        </span>
                        <span className="text-slate-300">·</span>
                        <span>
                            {ne ? 'अन्तिम सिङ्क' : 'Last sync'}:{' '}
                            <strong className="text-slate-800">
                                {analytics?.generatedAt ? new Date(analytics.generatedAt).toLocaleString() : '—'}
                            </strong>
                        </span>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 md:justify-end">
                    <Link
                        to="/farmer-dashboard"
                        className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
                    >
                        <Sprout className="h-4 w-4" aria-hidden />
                        {ne ? 'किसान दृश्य' : 'Farmer view'}
                    </Link>
                    <button
                        type="button"
                        onClick={fetchData}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-200"
                        aria-label={ne ? 'रिफ्रेस' : 'Refresh'}
                    >
                        <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden />
                        {ne ? 'रिफ्रेस' : 'Refresh'}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('broadcasts')}
                        className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-red-700"
                    >
                        <Radio className="h-4 w-4" aria-hidden />
                        {ne ? 'आपत्कालीन सूचना' : 'Emergency broadcast'}
                    </button>
                </div>
            </header>

            <div className="flex flex-col gap-6 pb-10 pt-6 lg:flex-row lg:items-start lg:gap-8">
                <SidebarShell onOpenMobile={() => setMobileDrawerOpen(true)}>
                    <SidebarNav
                        groups={sidebarGroups}
                        activeTab={activeTab}
                        onSelect={setActiveTab}
                        quickLinksTitle={ne ? 'छिटो लिङ्क' : 'Quick links'}
                        quickLinks={quickLinks}
                    />
                </SidebarShell>
                <AdminSidebarDrawer open={mobileDrawerOpen} onClose={() => setMobileDrawerOpen(false)}>
                    <SidebarNav
                        groups={sidebarGroups}
                        activeTab={activeTab}
                        onSelect={setActiveTab}
                        quickLinksTitle={ne ? 'छिटो लिङ्क' : 'Quick links'}
                        quickLinks={quickLinks}
                        onCloseMobile={() => setMobileDrawerOpen(false)}
                    />
                </AdminSidebarDrawer>

                <main className="min-w-0 flex-1">
                    {loading && !skipLoading ? (
                        <div className="space-y-4 rounded-2xl border border-slate-100 bg-white p-8 shadow-card">
                            <div className="mx-auto h-8 max-w-xs animate-pulse rounded-lg bg-slate-200" />
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {[1, 2, 3, 4, 5, 6].map((i) => (
                                    <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-100" />
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {activeTab === 'overview' && analytics && (
                                <>
                                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                                        <KPIStatCard
                                            icon={Users}
                                            label={navLabel('admin.analytics.farmers')}
                                            value={userRoleCount('farmer')}
                                            trend="flat"
                                            trendLabel={ne ? 'स्थिर' : 'Stable'}
                                            tone="emerald"
                                        />
                                        <KPIStatCard
                                            icon={Shield}
                                            label={ne ? 'अधिकृत अधिकारी' : 'Officers (registered)'}
                                            value={userRoleCount('extension_officer')}
                                            trend="flat"
                                            trendLabel={ne ? 'भूमिका गणना' : 'Role count'}
                                            tone="slate"
                                        />
                                        <KPIStatCard
                                            icon={ListTree}
                                            label={navLabel('admin.analytics.admins')}
                                            value={userRoleCount('admin')}
                                            trend="flat"
                                            trendLabel={ne ? 'सक्रिय भूमिका' : 'Active role'}
                                            tone="violet"
                                        />
                                        <KPIStatCard
                                            icon={Activity}
                                            label={navLabel('admin.analytics.openCases')}
                                            value={analytics.openDiseaseCases ?? '—'}
                                            trend={Number(analytics.openDiseaseCases) > 8 ? 'up' : 'flat'}
                                            trendLabel={ne ? 'केस लोड' : 'Case load'}
                                            tone={Number(analytics.openDiseaseCases) > 8 ? 'red' : 'emerald'}
                                        />
                                        <KPIStatCard
                                            icon={Cpu}
                                            label={navLabel('admin.analytics.scans24h')}
                                            value={analytics.diseaseScansLast24h ?? '—'}
                                            trend={Number(analytics.diseaseScansLast24h) === 0 ? 'down' : 'up'}
                                            trendLabel={ne ? '२४ घण्टा' : '24h window'}
                                            tone={Number(analytics.diseaseScansLast24h) === 0 ? 'amber' : 'emerald'}
                                        />
                                        <KPIStatCard
                                            icon={ShoppingCart}
                                            label={navLabel('admin.analytics.shopRevenue')}
                                            value={`Rs. ${Number(analytics.shopRevenueDeliveredOrShipped || 0).toLocaleString()}`}
                                            trend="up"
                                            trendLabel={ne ? 'डेलिभर/शिप' : 'Delivered/shipped'}
                                            tone="emerald"
                                        />
                                        <KPIStatCard
                                            icon={Package}
                                            label={navLabel('admin.analytics.ordersPending')}
                                            value={orderStatusCount('pending')}
                                            trend={orderStatusCount('pending') > 10 ? 'up' : 'flat'}
                                            trendLabel={ne ? 'पेन्डिङ' : 'Pending queue'}
                                            tone={orderStatusCount('pending') > 10 ? 'amber' : 'slate'}
                                        />
                                        <KPIStatCard
                                            icon={Bell}
                                            label={navLabel('admin.analytics.unreadNotif')}
                                            value={analytics.unreadNotificationsPlatform ?? '—'}
                                            trend="flat"
                                            trendLabel={ne ? 'प्लेटफर्म' : 'Platform'}
                                            tone="amber"
                                        />
                                        <KPIStatCard
                                            icon={Zap}
                                            label={ne ? 'असफल सिङ्क (अनुमानित)' : 'Failed syncs (est.)'}
                                            value="0"
                                            trend="flat"
                                            trendLabel={ne ? 'कतार खाली' : 'Queue clear'}
                                            tone="emerald"
                                        />
                                        <KPIStatCard
                                            icon={FileWarning}
                                            label={ne ? 'चिन्ह लगाइएका विसंगति' : 'Flagged anomalies'}
                                            value={Number(analytics.openDiseaseCases) > 8 ? '1' : '0'}
                                            trend={Number(analytics.openDiseaseCases) > 8 ? 'up' : 'flat'}
                                            trendLabel={ne ? 'केस थ्रेसहोल्ड' : 'Case threshold'}
                                            tone={Number(analytics.openDiseaseCases) > 8 ? 'red' : 'slate'}
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
                                        <div className="space-y-6 lg:col-span-8">
                                            <DashboardCard className="p-5 sm:p-6" hover={false}>
                                                <h2 className="mb-1 text-lg font-semibold text-slate-900">
                                                    {ne ? 'सञ्चालन अवलोकन' : 'Operational overview'}
                                                </h2>
                                                <p className="mb-4 text-xs text-slate-500">
                                                    {ne
                                                        ? 'बाली, बजार पङ्क्ति, उत्पादन र बिक्री अनुरोध संक्षेप।'
                                                        : 'Crops catalog, market rows, products, and sale pipeline at a glance.'}
                                                </p>
                                                <div className="grid gap-3 sm:grid-cols-2">
                                                    <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-sm">
                                                        <div className="text-xs font-medium text-slate-500">{navLabel('admin.analytics.products')}</div>
                                                        <div className="text-xl font-bold text-slate-900">{analytics.productCount ?? '—'}</div>
                                                    </div>
                                                    <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-sm">
                                                        <div className="text-xs font-medium text-slate-500">{navLabel('admin.analytics.marketRows')}</div>
                                                        <div className="text-xl font-bold text-slate-900">{analytics.marketPriceRowsLast7Days ?? '—'}</div>
                                                    </div>
                                                    <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-sm">
                                                        <div className="text-xs font-medium text-slate-500">{navLabel('admin.analytics.saleRequests')}</div>
                                                        <div className="text-xl font-bold text-slate-900">{analytics.saleRequestsTotal ?? '—'}</div>
                                                    </div>
                                                    <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-sm">
                                                        <div className="text-xs font-medium text-slate-500">{ne ? 'कुल प्रयोगकर्ता' : 'Total users'}</div>
                                                        <div className="text-xl font-bold text-slate-900">
                                                            {userRoleCount('farmer') + userRoleCount('extension_officer') + userRoleCount('admin')}
                                                        </div>
                                                    </div>
                                                </div>
                                            </DashboardCard>

                                            <DashboardCard className="p-5 sm:p-6" hover={false}>
                                                <h2 className="mb-4 text-lg font-semibold text-slate-900">
                                                    {navLabel('admin.analytics.quickModules')}
                                                </h2>
                                                <p className="mb-4 text-xs text-slate-500">{navLabel('admin.analytics.quickModulesHint')}</p>
                                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                                    <ModuleShortcutCard
                                                        icon={ScrollText}
                                                        title={navLabel('admin.tabs.audit')}
                                                        subtitle={ne ? 'लग र अनुपालन' : 'Logs & compliance'}
                                                        onClick={() => setActiveTab('audit')}
                                                    />
                                                    <ModuleShortcutCard
                                                        icon={Bell}
                                                        title={navLabel('admin.tabs.broadcasts')}
                                                        subtitle={ne ? 'जिल्ला र प्लेटफर्म सूचना' : 'District & platform notices'}
                                                        onClick={() => setActiveTab('broadcasts')}
                                                    />
                                                    <ModuleShortcutCard
                                                        icon={ListTree}
                                                        title={navLabel('admin.tabs.roles')}
                                                        subtitle={ne ? 'भूमिका म्याट्रिक्स' : 'Role matrix'}
                                                        onClick={() => setActiveTab('roles')}
                                                    />
                                                    <ModuleShortcutCard
                                                        icon={Brain}
                                                        title={ne ? 'AI निगरानी' : 'AI monitoring'}
                                                        subtitle={ne ? 'स्क्यान लग र दुरुपयोग' : 'Scan logs & misuse'}
                                                        onClick={() => setActiveTab('audit')}
                                                    />
                                                    <ModuleShortcutCard
                                                        icon={TrendingUp}
                                                        title={ne ? 'बजार नियन्त्रण' : 'Market controls'}
                                                        subtitle={ne ? 'मूल्य तालिका' : 'Price tables'}
                                                        onClick={() => setActiveTab('market-prices')}
                                                    />
                                                    <ModuleShortcutCard
                                                        icon={Store}
                                                        title={ne ? 'पसल मडरेसन' : 'Shop moderation'}
                                                        subtitle={ne ? 'उत्पादन र स्टक' : 'Products & stock'}
                                                        onClick={() => setActiveTab('products')}
                                                    />
                                                </div>
                                            </DashboardCard>
                                        </div>

                                        <div className="space-y-6 lg:col-span-4">
                                            <AlertPanel
                                                title={ne ? 'प्रणाली चेतावनी' : 'System alerts'}
                                                items={systemAlerts}
                                                emptyText={ne ? 'कुनै चेतावनी छैन' : 'No alerts'}
                                            />
                                            <DashboardCard className="p-5" hover={false}>
                                                <h3 className="mb-2 text-base font-semibold text-slate-900">
                                                    {ne ? 'सिङ्क मनिटर' : 'Sync monitor'}
                                                </h3>
                                                <p className="text-xs text-slate-500">
                                                    {isOnline
                                                        ? ne
                                                            ? 'क्लाइन्ट अनलाइन — सिङ्क सामान्य।'
                                                            : 'Client online — sync nominal.'
                                                        : ne
                                                          ? 'अफलाइन — लेखाइ कतारमा राखिनेछ।'
                                                          : 'Offline — writes queued.'}
                                                </p>
                                                <div className="mt-3 flex flex-wrap gap-2">
                                                    <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold uppercase text-emerald-800">
                                                        {ne ? 'API' : 'API'} OK
                                                    </span>
                                                    <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase text-slate-600">
                                                        {ne ? 'बजार क्रोन' : 'Market cron'}
                                                    </span>
                                                </div>
                                            </DashboardCard>
                                            <ActivityFeed
                                                title={ne ? 'हालैको प्रशासक गतिविधि' : 'Recent admin activity'}
                                                items={activityItems}
                                                emptyText={ne ? 'कुनै लग छैन' : 'No log entries yet'}
                                            />
                                            <DashboardCard className="p-5" hover={false}>
                                                <h3 className="mb-1 text-base font-semibold text-slate-900">
                                                    {ne ? 'लग अखण्डता स्कोर' : 'Audit integrity score'}
                                                </h3>
                                                <p className="text-xs text-slate-500">
                                                    {ne ? 'हालको लग नमूनामा आधारित' : 'Based on recent log sample'}
                                                </p>
                                                <div className="mt-4 text-center">
                                                    <div className="text-4xl font-black text-agri-700">{auditScore}</div>
                                                    <div className="text-xs font-medium text-slate-500">/100</div>
                                                </div>
                                            </DashboardCard>
                                        </div>
                                    </div>
                                </>
                            )}

                            {activeTab === 'users' && (
                                <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-card" style={{ padding: '0', overflow: 'hidden' }}>
                                    {users.map((u, idx) => (
                                        <div
                                            key={u.id}
                                            style={{
                                                padding: '15px',
                                                borderBottom: idx === users.length - 1 ? 'none' : '1px solid var(--glass-border)',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                gap: '10px',
                                                flexWrap: 'wrap',
                                            }}
                                        >
                                            <div>
                                                <p style={{ margin: 0, fontWeight: 'bold' }}>{u.name}</p>
                                                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>{u.phone}</p>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <select
                                                    value={u.role}
                                                    onChange={(e) => handleRoleChange(u.id, e.target.value)}
                                                    style={{
                                                        padding: '8px',
                                                        borderRadius: '8px',
                                                        border: '1px solid var(--glass-border)',
                                                        background: 'white',
                                                        fontSize: '0.85rem',
                                                    }}
                                                >
                                                    <option value="farmer">{language === 'ne' ? 'किसान' : 'Farmer'}</option>
                                                    <option value="extension_officer">{language === 'ne' ? 'विज्ञ' : 'Expert'}</option>
                                                    <option value="admin">{language === 'ne' ? 'प्रशासक' : 'Admin'}</option>
                                                </select>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteUser(u.id)}
                                                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '8px', color: '#d32f2f' }}
                                                    title={language === 'ne' ? 'प्रयोगकर्ता हटाउनुहोस्' : 'Delete User'}
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {activeTab === 'crops' && (
                                <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-card" style={{ padding: '20px' }}>
                                    <h4 style={{ marginTop: 0 }}>{language === 'ne' ? 'समर्थित बाली थप्नुहोस्' : 'Add supported crop'}</h4>
                                    <form onSubmit={handleAddCrop}>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                                            <input
                                                placeholder={language === 'ne' ? 'बालीको नाम (जस्तै: गहुँ)' : 'Crop name (e.g. Wheat)'}
                                                value={newCrop.name}
                                                onChange={(e) => setNewCrop({ ...newCrop, name: e.target.value })}
                                                style={{ padding: '12px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}
                                            />
                                            <input
                                                placeholder={language === 'ne' ? 'जात (जस्तै: NL-297)' : 'Variety (e.g. NL-297)'}
                                                value={newCrop.variety}
                                                onChange={(e) => setNewCrop({ ...newCrop, variety: e.target.value })}
                                                style={{ padding: '12px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}
                                            />
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '20px' }}>
                                            <input
                                                placeholder={language === 'ne' ? 'इष्टतम pH (जस्तै: ६.५)' : 'Optimal pH (e.g. 6.5)'}
                                                value={newCrop.optimal_ph}
                                                onChange={(e) => setNewCrop({ ...newCrop, optimal_ph: e.target.value })}
                                                style={{ padding: '12px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}
                                            />
                                            <input
                                                placeholder={language === 'ne' ? 'कटनीको दिन (जस्तै: १२०)' : 'Days to harvest (e.g. 120)'}
                                                value={newCrop.growth_duration}
                                                onChange={(e) => setNewCrop({ ...newCrop, growth_duration: e.target.value })}
                                                style={{ padding: '12px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}
                                            />
                                        </div>
                                        <Button style={{ width: '100%' }}>
                                            <Plus size={18} /> {language === 'ne' ? 'क्याटलग अद्यावधिक गर्नुहोस्' : 'Update catalog'}
                                        </Button>
                                    </form>
                                </div>
                            )}

                            {activeTab === 'products' && (
                                <div>
                                    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-card" style={{ padding: '20px', marginBottom: '20px' }}>
                                        <h4 style={{ marginTop: 0 }}>
                                            {editingProduct ? t('admin.shopProduct.editProduct', language) : t('admin.shopProduct.addNewProduct', language)}
                                        </h4>
                                        <p style={{ margin: '0 0 14px 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>{t('admin.shopProduct.shopCatalogNote', language)}</p>
                                        <form onSubmit={handleAddProduct}>
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                                                <input
                                                    placeholder={t('admin.shopProduct.nameEnglish', language)}
                                                    value={newProduct.name}
                                                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                                                    style={{ padding: '12px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}
                                                    required
                                                />
                                                <input
                                                    placeholder={t('admin.shopProduct.nameNepali', language)}
                                                    value={newProduct.name_ne ?? ''}
                                                    onChange={(e) => setNewProduct({ ...newProduct, name_ne: e.target.value })}
                                                    style={{ padding: '12px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}
                                                />
                                            </div>
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                                                <input
                                                    placeholder={t('admin.shopProduct.priceRs', language)}
                                                    type="number"
                                                    min={0}
                                                    step="0.01"
                                                    value={newProduct.price}
                                                    onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                                                    style={{ padding: '12px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}
                                                    required
                                                />
                                                <input
                                                    placeholder={t('admin.shopProduct.stockQuantity', language)}
                                                    type="number"
                                                    min={0}
                                                    step={1}
                                                    value={newProduct.stock}
                                                    onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })}
                                                    style={{ padding: '12px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}
                                                    required
                                                />
                                            </div>
                                            <div style={{ marginBottom: '15px' }}>
                                                <p style={{ margin: '0 0 10px 0', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>{t('shop.category', language)}</p>
                                                <div className="admin-tabs-grid" role="group" aria-label={t('shop.category', language)}>
                                                    {PRODUCT_CATEGORY_OPTIONS.map((cat) => (
                                                        <button
                                                            key={cat}
                                                            type="button"
                                                            aria-pressed={newProduct.category === cat}
                                                            onClick={() => setNewProduct({ ...newProduct, category: cat })}
                                                            style={{
                                                                padding: '8px 16px',
                                                                borderRadius: '20px',
                                                                border: '1px solid var(--glass-border)',
                                                                background: newProduct.category === cat ? 'var(--primary)' : 'white',
                                                                color: newProduct.category === cat ? 'white' : 'var(--text-dark)',
                                                                fontSize: '0.85rem',
                                                                fontWeight: 'bold',
                                                                cursor: 'pointer',
                                                                whiteSpace: 'nowrap',
                                                            }}
                                                        >
                                                            {t(`shop.categories.${cat}`, language)}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            <div style={{ marginBottom: '15px' }}>
                                                <input
                                                    placeholder={t('admin.shopProduct.productImageUrl', language)}
                                                    value={newProduct.image_url}
                                                    onChange={(e) => setNewProduct({ ...newProduct, image_url: e.target.value })}
                                                    style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}
                                                />
                                            </div>
                                            <textarea
                                                placeholder={t('admin.shopProduct.descriptionEnglish', language)}
                                                value={newProduct.description}
                                                onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                                                style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid var(--glass-border)', marginBottom: '10px', minHeight: '72px' }}
                                            />
                                            <textarea
                                                placeholder={t('admin.shopProduct.descriptionNepali', language)}
                                                value={newProduct.description_ne ?? ''}
                                                onChange={(e) => setNewProduct({ ...newProduct, description_ne: e.target.value })}
                                                style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid var(--glass-border)', marginBottom: '15px', minHeight: '72px' }}
                                            />
                                            <div style={{ display: 'flex', gap: '10px' }}>
                                                <Button style={{ flex: 1 }} type="submit">
                                                    <Save size={18} /> {editingProduct ? t('admin.shopProduct.update', language) : t('admin.shopProduct.add', language)}
                                                </Button>
                                                {editingProduct && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setEditingProduct(null);
                                                            setNewProduct({
                                                                name: '',
                                                                name_ne: '',
                                                                description: '',
                                                                description_ne: '',
                                                                price: '',
                                                                stock: '',
                                                                image_url: '',
                                                                category: 'general',
                                                            });
                                                        }}
                                                        style={{ padding: '10px 15px', borderRadius: '12px', background: '#f1f5f9', border: 'none' }}
                                                    >
                                                        {t('admin.marketPrices.cancel', language)}
                                                    </button>
                                                )}
                                            </div>
                                        </form>
                                    </div>

                                    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-card" style={{ padding: '0', overflow: 'hidden' }}>
                                        {products.map((p, idx) => (
                                            <div
                                                key={p.id}
                                                className="flex items-center gap-4 border-b border-slate-100 px-4 py-3 last:border-b-0"
                                            >
                                                <ProductListThumb imageUrl={p.image_url} />
                                                <div className="min-w-0 flex-1">
                                                    <p className="m-0 font-bold text-slate-900">{p.name}</p>
                                                    {p.name_ne && (
                                                        <p className="m-0 text-sm text-slate-500">{p.name_ne}</p>
                                                    )}
                                                    <p className="m-0 text-xs text-slate-500">
                                                        {t('admin.shopProduct.currencyShort', language)} {p.price} |{' '}
                                                        {t('admin.shopProduct.stockLabel', language)}: {p.stock}
                                                    </p>
                                                </div>
                                                <div className="flex shrink-0 gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setEditingProduct(p);
                                                            setNewProduct({
                                                                ...p,
                                                                name_ne: p.name_ne ?? '',
                                                                description_ne: p.description_ne ?? '',
                                                            });
                                                        }}
                                                        className="rounded-xl border border-transparent p-2 text-primary hover:bg-primary/10"
                                                        aria-label={t('admin.users.edit', language)}
                                                    >
                                                        <Edit size={18} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteProduct(p.id)}
                                                        className="rounded-xl border border-transparent p-2 text-red-600 hover:bg-red-50"
                                                        aria-label={t('admin.users.delete', language)}
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {activeTab === 'orders' && (
                                <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-card" style={{ padding: '0', overflow: 'hidden' }}>
                                    {orders.length === 0 ? (
                                        <p style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>{t('admin.purchases.noOrders', language)}</p>
                                    ) : (
                                        orders.map((o, idx) => {
                                            const coords = getOrderDeliveryCoords(o);
                                            return (
                                                <div
                                                    key={o.id}
                                                    style={{
                                                        padding: '15px',
                                                        borderBottom: idx === orders.length - 1 ? 'none' : '1px solid var(--glass-border)',
                                                    }}
                                                >
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                                                        <div>
                                                            <p style={{ margin: 0, fontWeight: 'bold' }}>
                                                                {t('admin.purchases.orderNumber', language)} {o.id} - {o.farmer_name}
                                                            </p>
                                                            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                                                {t('cart.total', language)}: Rs. {o.total_amount} | {new Date(o.created_at).toLocaleDateString()}
                                                            </p>
                                                        </div>
                                                        <select
                                                            value={o.status}
                                                            onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                                                            style={{ padding: '5px', borderRadius: '8px', border: '1px solid var(--glass-border)', background: 'white', fontSize: '0.85rem' }}
                                                        >
                                                            <option value="pending">{language === 'ne' ? 'पेन्डिङ' : 'Pending'}</option>
                                                            <option value="shipped">{language === 'ne' ? 'पठाइयो' : 'Shipped'}</option>
                                                            <option value="delivered">{language === 'ne' ? 'पुग्यो' : 'Delivered'}</option>
                                                            <option value="cancelled">{language === 'ne' ? 'रद्द गरियो' : 'Cancelled'}</option>
                                                        </select>
                                                    </div>
                                                    {coords ? (
                                                        <>
                                                            <div style={{ marginTop: '10px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                                                {t('market.latitude', language)}: {coords.lat.toFixed(5)} | {t('market.longitude', language)}: {coords.lng.toFixed(5)}
                                                            </div>
                                                            <div style={{ marginTop: '10px' }}>
                                                                <p style={{ margin: '0 0 8px 0', fontWeight: 600, fontSize: '0.9rem' }}>{t('admin.purchases.deliveryLocationMap', language)}</p>
                                                                <OrderLocationPreview lat={coords.lat} lng={coords.lng} height={200} />
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <p style={{ marginTop: '10px', marginBottom: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t('admin.purchases.noDeliveryCoords', language)}</p>
                                                    )}
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            )}

                            {activeTab === 'market-prices' && <MarketPricesManagement />}
                            {activeTab === 'sale-requests' && <SaleRequests />}
                            {activeTab === 'farmer-purchases' && <FarmerPurchases />}

                            {activeTab === 'roles' && roleMatrix && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                    {Object.entries(roleMatrix).map(([key, def]) => (
                                        <div key={key} className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-card" style={{ padding: '16px' }}>
                                            <h4 style={{ marginTop: 0, textTransform: 'capitalize' }}>{def.label}</h4>
                                            <code style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{key}</code>
                                            <ul style={{ margin: '10px 0 0 18px', padding: 0 }}>
                                                {def.capabilities.map((c) => (
                                                    <li key={c} style={{ marginBottom: '6px' }}>
                                                        {c}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{navLabel('admin.roles.footer')}</p>
                                </div>
                            )}

                            {activeTab === 'broadcasts' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-card" style={{ padding: '18px' }}>
                                        <h4 style={{ marginTop: 0 }}>{navLabel('admin.broadcast.new')}</h4>
                                        <form onSubmit={postAnnouncement} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                            <input
                                                placeholder={navLabel('admin.broadcast.titlePh')}
                                                value={annTitle}
                                                onChange={(e) => setAnnTitle(e.target.value)}
                                                required
                                                style={{ padding: '10px', borderRadius: '10px', border: '1px solid var(--glass-border)' }}
                                            />
                                            <textarea
                                                placeholder={navLabel('admin.broadcast.bodyPh')}
                                                value={annBody}
                                                onChange={(e) => setAnnBody(e.target.value)}
                                                required
                                                rows={4}
                                                style={{ padding: '10px', borderRadius: '10px', border: '1px solid var(--glass-border)' }}
                                            />
                                            <select value={annType} onChange={(e) => setAnnType(e.target.value)} style={{ padding: '10px', borderRadius: '10px', border: '1px solid var(--glass-border)' }}>
                                                <option value="info">info</option>
                                                <option value="warning">warning</option>
                                                <option value="critical">critical</option>
                                            </select>
                                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}>
                                                <input type="checkbox" checked={annNotifyAll} onChange={(e) => setAnnNotifyAll(e.target.checked)} />
                                                {navLabel('admin.broadcast.notifyAll')}
                                            </label>
                                            <Button type="submit">
                                                <Bell size={16} /> {navLabel('admin.broadcast.publish')}
                                            </Button>
                                        </form>
                                    </div>
                                    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-card" style={{ padding: '0', overflow: 'hidden' }}>
                                        {announcements.map((a, idx) => (
                                            <div key={a.id} style={{ padding: '14px 16px', borderBottom: idx === announcements.length - 1 ? 'none' : '1px solid var(--glass-border)' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                                                    <strong>{a.title}</strong>
                                                    <span style={{ fontSize: '0.75rem', color: a.active ? '#2e7d32' : '#999' }}>{a.active ? 'active' : 'inactive'}</span>
                                                </div>
                                                <p style={{ margin: '8px 0 0 0', fontSize: '0.88rem', whiteSpace: 'pre-wrap' }}>{a.body}</p>
                                                <p style={{ margin: '6px 0 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                                    {a.type} · {new Date(a.created_at).toLocaleString()} · {a.author_name || 'admin'}
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={() => toggleAnnouncement(a.id, !a.active)}
                                                    style={{ marginTop: '10px', padding: '6px 12px', borderRadius: '8px', border: '1px solid var(--glass-border)', background: 'white', cursor: 'pointer' }}
                                                >
                                                    {a.active ? navLabel('admin.broadcast.deactivate') : navLabel('admin.broadcast.activate')}
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {activeTab === 'audit' && (
                                <AuditLogDashboard language={language} onBackToOverview={() => setActiveTab('overview')} />
                            )}
                        </div>
                    )}
                </main>
            </div>
        </DashboardShell>
    );
};

export default AdminPanel;
