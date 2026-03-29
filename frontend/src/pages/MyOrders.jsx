import { useState, useEffect } from 'react';
import { Package, Clock, CheckCircle, Truck, XCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';
import api from '../services/api';
import OrderLocationPreview from '../components/OrderLocationPreview';

const MyOrders = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();
    const { language } = useLanguage();

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        try {
            const { data } = await api.get('/api/orders/my');
            setOrders(data);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching orders', error);
            setLoading(false);
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'pending': return <Clock size={20} color="#ffa000" />;
            case 'shipped': return <Truck size={20} color="#1976d2" />;
            case 'delivered': return <CheckCircle size={20} color="#2e7d32" />;
            case 'cancelled': return <XCircle size={20} color="#d32f2f" />;
            default: return <Package size={20} />;
        }
    };

    if (loading) return <div className="agri-page">{t('common.loading', language)}</div>;

    return (
        <div className="agri-page pb-24">
            <h1 style={{ marginBottom: '20px' }}>{t('orders.title', language)}</h1>

            {orders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0' }}>
                    <p style={{ color: 'var(--text-muted)' }}>{t('orders.empty', language)}</p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {orders.map(order => (
                        <div key={order.id} className="glass-card" style={{ padding: '15px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                <span style={{ fontWeight: 'bold' }}>{t('orders.orderId', language)} #{order.id}</span>
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                                    {new Date(order.created_at).toLocaleDateString(language === 'ne' ? 'ne-NP' : 'en-GB')}
                                </span>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <p style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--primary)' }}>Rs. {order.total_amount}</p>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '5px' }}>
                                        {getStatusIcon(order.status)}
                                        <span style={{ textTransform: 'capitalize', fontSize: '0.9rem' }}>{order.status}</span>
                                    </div>
                                </div>
                            </div>
                            {Number.isFinite(Number(order.delivery_lat)) && Number.isFinite(Number(order.delivery_lng)) && (
                                <div style={{ marginTop: '15px' }}>
                                    <p style={{ margin: '0 0 8px 0', fontWeight: 600, fontSize: '0.9rem' }}>{t('cart.deliveryLocationLabel', language)}</p>
                                    <OrderLocationPreview lat={Number(order.delivery_lat)} lng={Number(order.delivery_lng)} height={180} />
                                    <div style={{ marginTop: '8px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                        {t('market.latitude', language)}: {Number(order.delivery_lat).toFixed(5)} | {t('market.longitude', language)}: {Number(order.delivery_lng).toFixed(5)}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default MyOrders;
