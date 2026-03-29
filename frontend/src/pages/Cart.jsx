import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Trash2, ArrowLeft, CheckCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';
import api from '../services/api';
import LocationMapPicker from '../components/LocationMapPicker';

const Cart = () => {
    const [cart, setCart] = useState([]);
    const [deliveryLocation, setDeliveryLocation] = useState(null);
    const [placingOrder, setPlacingOrder] = useState(false);
    const [orderSuccess, setOrderSuccess] = useState(false);
    const { user } = useAuth();
    const { language } = useLanguage();
    const navigate = useNavigate();

    useEffect(() => {
        const savedCart = localStorage.getItem(`cart_${user.id}`);
        if (savedCart) {
            setCart(JSON.parse(savedCart));
        } else {
            setCart([]);
        }
    }, [user.id]);

    useEffect(() => {
        const raw = localStorage.getItem(`cart_${user.id}`);
        if (!raw) return;
        let items;
        try {
            items = JSON.parse(raw);
        } catch {
            return;
        }
        if (!Array.isArray(items) || items.length === 0) return;
        let cancelled = false;
        (async () => {
            try {
                const { data } = await api.get(`/api/products?perCategory=2&lang=${language}`);
                if (cancelled) return;
                const byId = Object.fromEntries(data.map((p) => [p.id, p]));
                const merged = items.map((c) => ({
                    ...c,
                    name: byId[c.id]?.name ?? c.name,
                    description: byId[c.id]?.description ?? c.description,
                }));
                setCart(merged);
                localStorage.setItem(`cart_${user.id}`, JSON.stringify(merged));
            } catch (e) {
                console.error('Cart locale sync', e);
            }
        })();
        return () => { cancelled = true; };
    }, [language, user.id]);

    const removeFromCart = (id) => {
        const newCart = cart.filter(item => item.id !== id);
        setCart(newCart);
        localStorage.setItem(`cart_${user.id}`, JSON.stringify(newCart));
    };

    const updateQty = (id, delta) => {
        const newCart = cart.map(item => {
            if (item.id === id) {
                const newQty = Math.max(1, item.qty + delta);
                return { ...item, qty: newQty };
            }
            return item;
        });
        setCart(newCart);
        localStorage.setItem(`cart_${user.id}`, JSON.stringify(newCart));
    };

    const totalPrice = cart.reduce((a, c) => a + c.price * c.qty, 0);

    const handlePlaceOrder = async () => {
        if (cart.length === 0) return;
        if (!deliveryLocation || !Number.isFinite(deliveryLocation.lat) || !Number.isFinite(deliveryLocation.lng)) {
            alert(t('cart.selectLocationFirst', language));
            return;
        }
        setPlacingOrder(true);
        try {
            const orderItems = cart.map(item => ({
                product_id: item.id,
                quantity: item.qty,
                price: item.price
            }));

            await api.post('/api/orders', {
                orderItems,
                totalAmount: totalPrice,
                location: { lat: deliveryLocation.lat, lng: deliveryLocation.lng },
            });

            localStorage.removeItem(`cart_${user.id}`);
            setCart([]);
            setOrderSuccess(true);
            setTimeout(() => {
                navigate('/my-orders');
            }, 3000);
        } catch (error) {
            console.error('Order failed', error);
            alert(error.response?.data?.message || t('auth.errorGeneric', language));
        } finally {
            setPlacingOrder(false);
        }
    };

    if (orderSuccess) {
        return (
            <div className="agri-page" style={{ textAlign: 'center', marginTop: '50px' }}>
                <CheckCircle size={80} color="var(--primary)" style={{ marginBottom: '20px' }} />
                <h2>{t('cart.success', language)}</h2>
                <p>{t('cart.redirecting', language)}</p>
            </div>
        );
    }

    return (
        <div className="agri-page pb-24">
            <header style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '20px' }}>
                <Link to="/shop" style={{ color: 'var(--text)' }}><ArrowLeft /></Link>
                <h1>{t('cart.title', language)}</h1>
            </header>

            {cart.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0' }}>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>{t('cart.empty', language)}</p>
                    <Link to="/shop" className="btn-primary" style={{ textDecoration: 'none', display: 'inline-block' }}>{t('cart.goShopping', language)}</Link>
                </div>
            ) : (
                <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginBottom: '30px' }}>
                        {cart.map(item => (
                            <div key={item.id} className="glass-card" style={{ padding: '15px', display: 'flex', gap: '15px', alignItems: 'center' }}>
                                <div style={{ width: '60px', height: '60px', background: '#f5f5f5', borderRadius: '8px', flexShrink: 0 }}>
                                    {item.image_url && <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px' }} />}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <h3 style={{ fontSize: '1rem', marginBottom: '2px' }}>{item.name}</h3>
                                    <p style={{ color: 'var(--primary)', fontWeight: 'bold' }}>Rs. {item.price}</p>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#f5f5f5', borderRadius: '20px', padding: '2px 8px' }}>
                                        <button onClick={() => updateQty(item.id, -1)} style={{ background: 'transparent' }}>-</button>
                                        <span>{item.qty}</span>
                                        <button onClick={() => updateQty(item.id, 1)} style={{ background: 'transparent' }}>+</button>
                                    </div>
                                    <button onClick={() => removeFromCart(item.id)} style={{ color: '#e53935', background: 'transparent' }}><Trash2 size={20} /></button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="glass-card" style={{ padding: '20px', marginBottom: '20px' }}>
                        <label style={{ display: 'block', marginBottom: '10px', fontWeight: 600, color: 'var(--primary)' }}>
                            {t('cart.deliveryLocationLabel', language)}
                        </label>
                        <LocationMapPicker
                            value={deliveryLocation}
                            onChange={setDeliveryLocation}
                        />
                        <div style={{ marginTop: '10px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                            {deliveryLocation ? (
                                <>
                                    <div>{t('market.latitude', language)}: {deliveryLocation.lat.toFixed(5)}</div>
                                    <div>{t('market.longitude', language)}: {deliveryLocation.lng.toFixed(5)}</div>
                                </>
                            ) : (
                                <div>{t('market.pickOnMap', language)}</div>
                            )}
                        </div>
                    </div>

                    <div className="glass-card" style={{ padding: '20px', marginBottom: '20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                            <span>{t('cart.subtotal', language)}</span>
                            <span style={{ fontWeight: 'bold' }}>Rs. {totalPrice}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', fontSize: '1.2rem', fontWeight: 'bold' }}>
                            <span>{t('cart.total', language)}</span>
                            <span style={{ color: 'var(--primary)' }}>Rs. {totalPrice}</span>
                        </div>
                        <button
                            className="btn-primary"
                            onClick={handlePlaceOrder}
                            disabled={placingOrder || !deliveryLocation}
                            style={{ opacity: placingOrder || !deliveryLocation ? 0.65 : 1 }}
                        >
                            {placingOrder ? t('cart.processing', language) : t('cart.placeOrder', language)}
                        </button>
                    </div>
                </>
            )}
        </div>
    );
};

export default Cart;
