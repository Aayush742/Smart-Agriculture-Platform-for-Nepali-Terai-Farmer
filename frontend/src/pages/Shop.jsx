import { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Minus, Search } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';
import { Link } from 'react-router-dom';
import LanguageToggle from '../components/LanguageToggle';
import api from '../services/api';

const Shop = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [cart, setCart] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('all');
    const { user } = useAuth();
    const { language } = useLanguage();

    useEffect(() => {
        const savedCart = localStorage.getItem(`cart_${user.id}`);
        if (savedCart) {
            setCart(JSON.parse(savedCart));
        }
    }, [user.id]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            try {
                const { data } = await api.get(`/api/products?perCategory=2&lang=${language}`);
                if (!cancelled) setProducts(data);
            } catch (error) {
                console.error('Error fetching products', error);
                if (!cancelled) setProducts([]);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [user.id, language]);

    useEffect(() => {
        if (products.length === 0) return;
        setCart((prev) => {
            if (prev.length === 0) return prev;
            const byId = Object.fromEntries(products.map((p) => [p.id, p]));
            const merged = prev.map((c) => {
                const p = byId[c.id];
                if (!p) return c;
                return { ...c, name: p.name, description: p.description };
            });
            const unchanged = merged.every(
                (m, i) => m.name === prev[i]?.name && m.description === prev[i]?.description
            );
            if (unchanged) return prev;
            localStorage.setItem(`cart_${user.id}`, JSON.stringify(merged));
            return merged;
        });
    }, [products, user.id]);

    const addToCart = (product) => {
        const exist = cart.find((x) => x.id === product.id);
        let newCart;
        if (exist) {
            newCart = cart.map((x) =>
                x.id === product.id ? { ...exist, qty: exist.qty + 1 } : x
            );
        } else {
            newCart = [...cart, { ...product, qty: 1 }];
        }
        setCart(newCart);
        localStorage.setItem(`cart_${user.id}`, JSON.stringify(newCart));
    };

    const removeFromCart = (product) => {
        const exist = cart.find((x) => x.id === product.id);
        let newCart;
        if (exist.qty === 1) {
            newCart = cart.filter((x) => x.id !== product.id);
        } else {
            newCart = cart.map((x) =>
                x.id === product.id ? { ...exist, qty: exist.qty - 1 } : x
            );
        }
        setCart(newCart);
        localStorage.setItem(`cart_${user.id}`, JSON.stringify(newCart));
    };

    const filteredProducts = products.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.description?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    if (loading) return <div className="agri-page">{t('shop.loading', language)}</div>;

    const cartCount = cart.reduce((a, c) => a + c.qty, 0);

    return (
        <div className="agri-page pb-24">
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1>{t('shop.title', language)}</h1>
                <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                    <LanguageToggle size="sm" variant="switch" />
                    <Link to="/cart" style={{ position: 'relative', color: 'var(--primary)' }}>
                        <ShoppingCart size={28} />
                        {cartCount > 0 && (
                            <span style={{
                                position: 'absolute', top: '-8px', right: '-8px',
                                background: 'var(--secondary)', color: 'white',
                                borderRadius: '50%', padding: '2px 6px', fontSize: '12px', fontWeight: 'bold'
                            }}>
                                {cartCount}
                            </span>
                        )}
                    </Link>
                </div>
            </header>

            <div className="admin-tabs-grid" style={{ marginBottom: '20px' }}>
                {['all', 'seeds', 'fertilizer', 'tools', 'general', 'equipment'].map(cat => (
                    <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        style={{
                            padding: '8px 16px', borderRadius: '20px', border: '1px solid var(--glass-border)',
                            background: selectedCategory === cat ? 'var(--primary)' : 'white',
                            color: selectedCategory === cat ? 'white' : 'var(--text-dark)',
                            fontSize: '0.85rem', fontWeight: 'bold', cursor: 'pointer', whiteSpace: 'nowrap'
                        }}
                    >
                        {t(`shop.categories.${cat}`, language)}
                    </button>
                ))}
            </div>

            <div className="glass-card" style={{ padding: '10px 15px', display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                <Search size={20} color="var(--text-muted)" />
                <input
                    type="text"
                    placeholder={t('shop.searchPlaceholder', language)}
                    style={{ border: 'none', background: 'transparent', width: '100%', outline: 'none', color: 'var(--text)' }}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                {filteredProducts.map(product => {
                    const cartItem = cart.find(item => item.id === product.id);
                    return (
                        <div key={product.id} className="glass-card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                            <div style={{ height: '120px', background: '#e0e0e0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {product.image_url ? (
                                    <img src={product.image_url} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                    <Plus size={40} color="#bdbdbd" />
                                )}
                            </div>
                            <div style={{ padding: '10px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '5px' }}>
                                    <h3 style={{ fontSize: '1rem', margin: 0 }}>{product.name}</h3>
                                    <span style={{ fontSize: '0.65rem', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', textTransform: 'uppercase' }}>{t(`shop.categories.${product.category}`, language)}</span>
                                </div>
                                {product.description && (
                                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '5px', lineHeight: '1.3' }}>
                                        {product.description}
                                    </p>
                                )}
                                <p style={{ color: 'var(--primary)', fontWeight: 'bold', marginBottom: '10px' }}>Rs. {product.price}</p>

                                {cartItem ? (
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
                                        <button onClick={() => removeFromCart(product)} style={{ background: '#f5f5f5', borderRadius: '8px', padding: '5px' }}><Minus size={16} /></button>
                                        <span style={{ fontWeight: 'bold' }}>{cartItem.qty}</span>
                                        <button onClick={() => addToCart(product)} style={{ background: 'var(--primary)', color: 'white', borderRadius: '8px', padding: '5px' }}><Plus size={16} /></button>
                                    </div>
                                ) : (
                                    <button
                                        className="btn-primary"
                                        style={{ padding: '8px', fontSize: '0.8rem', marginTop: 'auto' }}
                                        onClick={() => addToCart(product)}
                                        disabled={product.stock <= 0}
                                    >
                                        {product.stock > 0 ? t('shop.addToCart', language) : t('shop.outOfStock', language)}
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default Shop;
