import { useState, useEffect } from 'react';
import { ShoppingCart, User, Calendar, Package, Search, Filter } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';

const FarmerPurchases = () => {
    const { language } = useLanguage();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedOrder, setSelectedOrder] = useState(null);

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        try {
            setLoading(true);
            const response = await api.get('/api/orders');
            setOrders(response.data);
        } catch (error) {
            console.error('Failed to fetch orders', error);
            alert(language === 'ne' ? t('admin.purchases.error', language) : 'Failed to load purchase history');
        } finally {
            setLoading(false);
        }
    };

    const fetchOrderDetails = async (orderId) => {
        try {
            const response = await api.get(`/api/orders/${orderId}`);
            setSelectedOrder(response.data);
        } catch (error) {
            console.error('Failed to fetch order details', error);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'pending': return '#ffa000';
            case 'shipped': return '#1976d2';
            case 'delivered': return '#2e7d32';
            case 'cancelled': return '#d32f2f';
            default: return '#757575';
        }
    };

    const filteredOrders = orders.filter(order => {
        const matchesSearch = order.farmer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            order.id.toString().includes(searchTerm);
        const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const totalRevenue = orders
        .filter(o => o.status === 'delivered')
        .reduce((sum, o) => sum + parseFloat(o.total_amount || 0), 0);

    if (loading) {
        return (
            <div className="agri-page" style={{ paddingBottom: '100px', paddingTop: '20px' }}>
                <p style={{ textAlign: 'center', padding: '40px' }}>{t('admin.purchases.loading', language)}</p>
            </div>
        );
    }

    return (
        <div className="agri-page" style={{ paddingBottom: '100px', paddingTop: '20px' }}>
            <header style={{ marginBottom: '25px' }}>
                <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <ShoppingCart size={28} color="var(--primary)" /> {t('admin.purchases.title', language)}
                </h2>
                <p style={{ margin: '5px 0 0 0', color: 'var(--text-muted)' }}>
                    {t('admin.purchases.subtitle', language)}
                </p>
            </header>

            {/* Summary Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginBottom: '20px' }}>
                <div className="glass-card" style={{ padding: '20px', borderLeft: '5px solid var(--primary)' }}>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{t('admin.purchases.totalOrders', language)}</p>
                    <p style={{ margin: '5px 0 0 0', fontSize: '1.8rem', fontWeight: '700', color: 'var(--primary)' }}>
                        {orders.length}
                    </p>
                </div>
                <div className="glass-card" style={{ padding: '20px', borderLeft: '5px solid #2e7d32' }}>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{t('admin.purchases.delivered', language)}</p>
                    <p style={{ margin: '5px 0 0 0', fontSize: '1.8rem', fontWeight: '700', color: '#2e7d32' }}>
                        {orders.filter(o => o.status === 'delivered').length}
                    </p>
                </div>
                <div className="glass-card" style={{ padding: '20px', borderLeft: '5px solid #ffa000' }}>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{t('admin.purchases.totalRevenue', language)}</p>
                    <p style={{ margin: '5px 0 0 0', fontSize: '1.8rem', fontWeight: '700', color: '#ffa000' }}>
                        Rs. {totalRevenue.toFixed(2)}
                    </p>
                </div>
            </div>

            {/* Filters */}
            <div style={{ display: 'flex', gap: '15px', marginBottom: '20px', flexWrap: 'wrap' }}>
                <div className="glass-card" style={{ flex: 1, minWidth: '200px', padding: '15px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Search size={20} color="var(--text-muted)" />
                    <input
                        type="text"
                        placeholder={t('admin.purchases.searchPlaceholder', language)}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{
                            flex: 1,
                            border: 'none',
                            outline: 'none',
                            background: 'transparent',
                            fontSize: '1rem'
                        }}
                    />
                </div>
                <div className="glass-card" style={{ padding: '15px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Filter size={20} color="var(--text-muted)" />
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        style={{
                            padding: '8px 12px',
                            border: 'none',
                            background: 'transparent',
                            fontSize: '1rem',
                            cursor: 'pointer'
                        }}
                    >
                        <option value="all">{t('admin.purchases.allStatus', language)}</option>
                        <option value="pending">{language === 'ne' ? 'पेन्डिङ' : 'Pending'}</option>
                        <option value="shipped">{language === 'ne' ? 'पठाइयो' : 'Shipped'}</option>
                        <option value="delivered">{language === 'ne' ? 'पुग्यो' : 'Delivered'}</option>
                        <option value="cancelled">{language === 'ne' ? 'रद्द गरियो' : 'Cancelled'}</option>
                    </select>
                </div>
            </div>

            {/* Orders List */}
            {filteredOrders.length === 0 ? (
                <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
                    <Package size={48} color="var(--text-muted)" style={{ marginBottom: '15px' }} />
                    <p style={{ color: 'var(--text-muted)' }}>{t('admin.purchases.noOrders', language)}</p>
                </div>
            ) : (
                <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
                    {filteredOrders.map((order, idx) => (
                        <div
                            key={order.id}
                            style={{
                                padding: '20px',
                                borderBottom: idx === filteredOrders.length - 1 ? 'none' : '1px solid var(--glass-border)',
                                cursor: 'pointer',
                                background: selectedOrder?.id === order.id ? '#f8fafc' : 'transparent'
                            }}
                            onClick={() => {
                                if (selectedOrder?.id === order.id) {
                                    setSelectedOrder(null);
                                } else {
                                    fetchOrderDetails(order.id);
                                }
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                                        <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{t('admin.purchases.orderNumber', language)} {order.id}</h3>
                                        <span
                                            style={{
                                                padding: '4px 12px',
                                                borderRadius: '20px',
                                                background: getStatusColor(order.status) + '20',
                                                color: getStatusColor(order.status),
                                                fontSize: '0.75rem',
                                                fontWeight: '600',
                                                textTransform: 'capitalize'
                                            }}
                                        >
                                            {language === 'ne' ? (
                                                order.status === 'pending' ? 'पेन्डिङ' :
                                                    order.status === 'shipped' ? 'पठाइयो' :
                                                        order.status === 'delivered' ? 'पुग्यो' : 'रद्द गरियो'
                                            ) : order.status}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                                        <User size={16} color="var(--text-muted)" />
                                        <span style={{ fontWeight: '600' }}>{order.farmer_name}</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                                        <Calendar size={16} color="var(--text-muted)" />
                                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                            {new Date(order.created_at).toLocaleString()}
                                        </span>
                                    </div>
                                    <div style={{ marginTop: '10px' }}>
                                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{t('admin.purchases.totalRevenue', language)}</p>
                                        <p style={{ margin: '5px 0 0 0', fontWeight: '700', color: 'var(--primary)', fontSize: '1.3rem' }}>
                                            Rs. {parseFloat(order.total_amount || 0).toFixed(2)}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {selectedOrder?.id === order.id && selectedOrder.orderItems && (
                                <div style={{
                                    marginTop: '20px',
                                    padding: '15px',
                                    background: 'white',
                                    borderRadius: '8px',
                                    border: '1px solid var(--glass-border)'
                                }}>
                                    <h4 style={{ marginTop: 0, marginBottom: '15px' }}>{t('admin.purchases.orderItems', language)}</h4>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        {selectedOrder.orderItems.map((item, itemIdx) => (
                                            <div
                                                key={itemIdx}
                                                style={{
                                                    padding: '12px',
                                                    background: '#f8fafc',
                                                    borderRadius: '8px',
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center'
                                                }}
                                            >
                                                <div>
                                                    <p style={{ margin: 0, fontWeight: '600' }}>{item.product_name}</p>
                                                    <p style={{ margin: '5px 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                                        {t('admin.purchases.quantity', language)}: {item.quantity} × Rs. {item.price}
                                                    </p>
                                                </div>
                                                <p style={{ margin: 0, fontWeight: '700', color: 'var(--primary)' }}>
                                                    Rs. {(parseFloat(item.quantity) * parseFloat(item.price)).toFixed(2)}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                    {selectedOrder.farmer_phone && (
                                        <div style={{ marginTop: '15px', padding: '10px', background: '#f8fafc', borderRadius: '8px' }}>
                                            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                                <strong>{t('admin.purchases.farmerPhone', language)}:</strong> {selectedOrder.farmer_phone}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default FarmerPurchases;

