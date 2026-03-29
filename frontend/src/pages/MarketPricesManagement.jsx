import { useState, useEffect } from 'react';
import { Package, Plus, Edit, Trash2, Image as ImageIcon, RefreshCcw, Save } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../contexts/LanguageContext';
import { t, getLocalizedCommodity } from '../utils/translations';

const VEGETABLES_LIST = [
    { en: 'Tomato', ne: 'गोलभेडा' },
    { en: 'Potato', ne: 'आलु' },
    { en: 'Onion', ne: 'प्याज' },
    { en: 'Garlic', ne: 'लसुन' },
    { en: 'Ginger', ne: 'अदुवा' },
    { en: 'Cabbage', ne: 'बन्दागोभी' },
    { en: 'Cauliflower', ne: 'काउली' },
    { en: 'Spinach', ne: 'पालुङ्गो' },
    { en: 'Mustard Greens', ne: 'तोरीको साग' },
    { en: 'Radish', ne: 'मूला' },
    { en: 'Carrot', ne: 'गाजर' },
    { en: 'Eggplant (Brinjal)', ne: 'भन्टा' },
    { en: 'Bitter Gourd', ne: 'करेला' },
    { en: 'Bottle Gourd', ne: 'लौका' },
    { en: 'Sponge Gourd', ne: 'घिरौंला' },
    { en: 'Snake Gourd', ne: 'चिचिण्डो' },
    { en: 'Capsicum (Bell Pepper)', ne: 'भेडे खुर्सानी' },
    { en: 'Green Chilli', ne: 'हरियो खुर्सानी' },
    { en: 'Coriander Leaves', ne: 'धनियाँको पात' },
    { en: 'Pumpkin', ne: 'फर्सी' },
    { en: 'Green Peas', ne: 'केराउ' },
    { en: 'Broccoli', ne: 'ब्रोकाउली' },
    { en: 'Cucumber', ne: 'काँक्रो' },
    { en: 'Pointed Gourd', ne: 'परवल' },
    { en: 'Okra (Lady Finger)', ne: 'भिन्डी' },
    { en: 'Yam', ne: 'तरुल' },
    { en: 'Sweet Potato', ne: 'सखरखण्ड' },
    { en: 'French Beans', ne: 'सिमी' },
    { en: 'Mushroom', ne: 'च्याउ' },
    { en: 'Turnip', ne: 'सलगम' }
];

const MarketPricesManagement = () => {
    const { language } = useLanguage();
    const [prices, setPrices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingPrice, setEditingPrice] = useState(null);
    const [isCustomCommodity, setIsCustomCommodity] = useState(false);
    const [customEnName, setCustomEnName] = useState('');
    const [customNeName, setCustomNeName] = useState('');
    const [formData, setFormData] = useState({
        commodity: '',
        market_name: 'Kathmandu Market',
        price: '',
        image_url: ''
    });

    useEffect(() => {
        fetchPrices();
    }, []);

    const fetchPrices = async () => {
        try {
            setLoading(true);
            const response = await api.get('/api/market/admin/prices');
            setPrices(response.data);
        } catch (error) {
            console.error('Failed to fetch prices', error);
            alert(t('admin.marketPrices.error', language));
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const payload = { ...formData };
            if (isCustomCommodity) {
                payload.commodity = customNeName ? `${customEnName} (${customNeName})` : customEnName;
            } else if (!payload.commodity || payload.commodity === 'OTHER') {
                alert(language === 'ne' ? 'कृपया उत्पादन छान्नुहोस्' : 'Please select a product');
                return;
            }

            if (editingPrice) {
                await api.post('/api/market/prices', payload);
                alert(t('admin.marketPrices.saveSuccess', language));
            } else {
                await api.post('/api/market/prices', payload);
                alert(t('admin.marketPrices.saveSuccess', language));
            }
            setShowForm(false);
            setEditingPrice(null);
            setFormData({
                commodity: '',
                market_name: 'Kathmandu Market',
                price: '',
                image_url: ''
            });
            setIsCustomCommodity(false);
            setCustomEnName('');
            setCustomNeName('');
            fetchPrices();
        } catch (error) {
            const errorMessage = error.response?.data?.message || t('admin.marketPrices.error', language);
            if (errorMessage.includes('Not authorized') || errorMessage.includes('user not found') || errorMessage.includes('token')) {
                alert(`${errorMessage}\n\n${language === 'ne' ? 'कृपया लगआउट गरेर फेरि लगइन गर्नुहोस्।' : 'Please logout and login again.'}`);
            } else {
                alert(errorMessage);
            }
        }
    };

    const handleEdit = (price) => {
        setEditingPrice(price);

        const commName = price.commodity_name || price.commodity;
        const existsListOption = VEGETABLES_LIST.find(v => `${v.en} (${v.ne})` === commName || v.en === commName || v.ne === commName);

        if (existsListOption) {
            setIsCustomCommodity(false);
            setFormData({
                commodity: `${existsListOption.en} (${existsListOption.ne})`,
                market_name: price.market_name,
                price: price.price_per_kg || price.price,
                image_url: price.image_url || ''
            });
        } else {
            setIsCustomCommodity(true);
            setFormData({
                commodity: 'OTHER',
                market_name: price.market_name,
                price: price.price_per_kg || price.price,
                image_url: price.image_url || ''
            });
            const match = commName.match(/^(.*?)\s\((.*)\)$/);
            if (match) {
                setCustomEnName(match[1]);
                setCustomNeName(match[2]);
            } else {
                setCustomEnName(commName);
                setCustomNeName('');
            }
        }
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm(t('admin.marketPrices.confirmDelete', language))) return;
        try {
            await api.delete(`/api/market/prices/${id}`);
            alert(t('admin.marketPrices.deleteSuccess', language));
            fetchPrices();
        } catch (error) {
            alert(error.response?.data?.message || t('admin.marketPrices.error', language));
        }
    };

    const handleCancel = () => {
        setShowForm(false);
        setEditingPrice(null);
        setFormData({
            commodity: '',
            market_name: 'Kathmandu Market',
            price: '',
            image_url: '',
            description: ''
        });
        setIsCustomCommodity(false);
        setCustomEnName('');
        setCustomNeName('');
    };

    if (loading) {
        return (
            <div className="agri-page" style={{ paddingBottom: '100px', paddingTop: '20px' }}>
                <p style={{ textAlign: 'center', padding: '40px' }}>{t('admin.marketPrices.loading', language)}</p>
            </div>
        );
    }

    return (
        <div className="agri-page" style={{ paddingBottom: '100px', paddingTop: '20px' }}>
            <header style={{ marginBottom: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Package size={28} color="var(--primary)" /> {t('admin.marketPrices.title', language)}
                    </h2>
                    <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                        {t('admin.marketPrices.subtitle', language)}
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                        onClick={fetchPrices}
                        style={{
                            border: 'none',
                            background: 'var(--primary)',
                            color: 'white',
                            padding: '10px 15px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px'
                        }}
                    >
                        <RefreshCcw size={18} />
                        {t('admin.marketPrices.refresh', language)}
                    </button>
                    <button
                        onClick={() => setShowForm(true)}
                        style={{
                            border: 'none',
                            background: 'var(--primary)',
                            color: 'white',
                            padding: '10px 15px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px'
                        }}
                    >
                        <Plus size={18} />
                        {t('admin.marketPrices.addProduct', language)}
                    </button>
                </div>
            </header>

            {/* Add/Edit Form */}
            {showForm && (
                <div className="glass-card" style={{ padding: '25px', marginBottom: '20px' }}>
                    <h3 style={{ marginTop: 0, marginBottom: '20px' }}>
                        {editingPrice ? t('admin.marketPrices.editProductPrice', language) : t('admin.marketPrices.addNewProductPrice', language)}
                    </h3>
                    <form onSubmit={handleSubmit}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600', fontSize: '0.9rem' }}>
                                    {t('admin.marketPrices.productName', language)} <span style={{ color: 'red' }}>*</span>
                                </label>

                                {!isCustomCommodity ? (
                                    <>
                                        <select
                                            required={!isCustomCommodity}
                                            value={formData.commodity}
                                            onChange={(e) => {
                                                setFormData({ ...formData, commodity: e.target.value });
                                            }}
                                            style={{
                                                width: '100%',
                                                padding: '10px',
                                                border: '1px solid var(--glass-border)',
                                                borderRadius: '8px',
                                                fontSize: '1rem',
                                                background: 'white',
                                                color: 'var(--text)'
                                            }}
                                        >
                                            <option value="">{language === 'ne' ? 'तरकारी छान्नुहोस्...' : 'Select Vegetable...'}</option>
                                            {VEGETABLES_LIST.map((veg, idx) => (
                                                <option key={idx} value={`${veg.en} (${veg.ne})`}>
                                                    {language === 'ne' ? `${veg.ne} (${veg.en})` : `${veg.en} (${veg.ne})`}
                                                </option>
                                            ))}
                                        </select>
                                        <div style={{ marginTop: '8px', textAlign: 'right' }}>
                                            <button
                                                type="button"
                                                onClick={() => { setIsCustomCommodity(true); setFormData({ ...formData, commodity: 'OTHER' }); }}
                                                style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.85rem', textDecoration: 'underline' }}
                                            >
                                                {language === 'ne' ? '+ म्यानुअल रूपमा प्रविष्ट गर्नुहोस्' : '+ Enter Manually'}
                                            </button>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div style={{ display: 'flex', gap: '10px' }}>
                                            <div style={{ flex: 1 }}>
                                                <input
                                                    type="text"
                                                    required={isCustomCommodity}
                                                    value={customEnName}
                                                    onChange={(e) => setCustomEnName(e.target.value)}
                                                    placeholder={language === 'ne' ? 'अङ्ग्रेजी नाम' : 'English Name'}
                                                    style={{
                                                        width: '100%',
                                                        padding: '10px',
                                                        border: '1px solid var(--glass-border)',
                                                        borderRadius: '8px',
                                                        fontSize: '0.9rem'
                                                    }}
                                                />
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <input
                                                    type="text"
                                                    required={isCustomCommodity}
                                                    value={customNeName}
                                                    onChange={(e) => setCustomNeName(e.target.value)}
                                                    placeholder={language === 'ne' ? 'नेपाली नाम' : 'Nepali Name'}
                                                    style={{
                                                        width: '100%',
                                                        padding: '10px',
                                                        border: '1px solid var(--glass-border)',
                                                        borderRadius: '8px',
                                                        fontSize: '0.9rem'
                                                    }}
                                                />
                                            </div>
                                        </div>
                                        <div style={{ marginTop: '8px', textAlign: 'right' }}>
                                            <button
                                                type="button"
                                                onClick={() => { setIsCustomCommodity(false); setFormData({ ...formData, commodity: '' }); setCustomEnName(''); setCustomNeName(''); }}
                                                style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.85rem', textDecoration: 'underline' }}
                                            >
                                                {language === 'ne' ? 'सूचीबाट छान्नुहोस्' : 'Select from list'}
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600', fontSize: '0.9rem' }}>
                                    {t('admin.marketPrices.marketName', language)} <span style={{ color: 'red' }}>*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={formData.market_name}
                                    onChange={(e) => setFormData({ ...formData, market_name: e.target.value })}
                                    placeholder={language === 'ne' ? 'जस्तै: काठमाडौं बजार' : "e.g., Kathmandu Market"}
                                    style={{
                                        width: '100%',
                                        padding: '10px',
                                        border: '1px solid var(--glass-border)',
                                        borderRadius: '8px',
                                        fontSize: '1rem'
                                    }}
                                />
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600', fontSize: '0.9rem' }}>
                                    {t('admin.marketPrices.pricePerKg', language)} <span style={{ color: 'red' }}>*</span>
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    required
                                    value={formData.price}
                                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                    placeholder="e.g., 45.50"
                                    style={{
                                        width: '100%',
                                        padding: '10px',
                                        border: '1px solid var(--glass-border)',
                                        borderRadius: '8px',
                                        fontSize: '1rem'
                                    }}
                                />
                                <p style={{ margin: '5px 0 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                    {t('admin.marketPrices.priceHelp', language)}
                                </p>
                            </div>
                        </div>

                        <div style={{ marginBottom: '15px' }}>
                            <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600', fontSize: '0.9rem' }}>
                                <ImageIcon size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '5px' }} />
                                {t('admin.marketPrices.imageUrl', language)}
                            </label>
                            <input
                                type="url"
                                value={formData.image_url}
                                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                                placeholder="https://example.com/image.jpg"
                                style={{
                                    width: '100%',
                                    padding: '10px',
                                    border: '1px solid var(--glass-border)',
                                    borderRadius: '8px',
                                    fontSize: '1rem'
                                }}
                            />
                            {formData.image_url && (
                                <img
                                    src={formData.image_url}
                                    alt="Preview"
                                    onError={(e) => { e.target.style.display = 'none'; }}
                                    style={{
                                        width: '100px',
                                        height: '100px',
                                        objectFit: 'cover',
                                        borderRadius: '8px',
                                        marginTop: '10px',
                                        border: '1px solid var(--glass-border)'
                                    }}
                                />
                            )}
                        </div>

                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button
                                type="submit"
                                style={{
                                    flex: 1,
                                    padding: '12px',
                                    background: 'var(--primary)',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontWeight: '600',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '5px'
                                }}
                            >
                                <Save size={18} />
                                {editingPrice ? t('admin.marketPrices.updatePrice', language) : t('admin.marketPrices.addPrice', language)}
                            </button>
                            <button
                                type="button"
                                onClick={handleCancel}
                                style={{
                                    padding: '12px 20px',
                                    background: 'transparent',
                                    color: 'var(--text)',
                                    border: '1px solid var(--glass-border)',
                                    borderRadius: '8px',
                                    cursor: 'pointer'
                                }}
                            >
                                {t('admin.marketPrices.cancel', language)}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Prices List */}
            {prices.length === 0 ? (
                <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
                    <Package size={48} color="var(--text-muted)" style={{ marginBottom: '15px' }} />
                    <p style={{ color: 'var(--text-muted)' }}>{t('admin.marketPrices.noPrices', language)}</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gap: '15px' }}>
                    {prices.map((price) => (
                        <div key={price.id} className="glass-card" style={{ padding: '20px', display: 'flex', gap: '20px' }}>
                            {price.image_url && (
                                <img
                                    src={price.image_url}
                                    alt={getLocalizedCommodity(price.commodity_name || price.commodity, language)}
                                    onError={(e) => { e.target.style.display = 'none'; }}
                                    style={{
                                        width: '120px',
                                        height: '120px',
                                        objectFit: 'cover',
                                        borderRadius: '12px',
                                        border: '1px solid var(--glass-border)'
                                    }}
                                />
                            )}
                            <div style={{ flex: 1 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                                    <div>
                                        <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '700' }}>{getLocalizedCommodity(price.commodity_name || price.commodity, language)}</h3>
                                        <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                                            {price.market_name}
                                        </p>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: '700', color: 'var(--primary)' }}>
                                            Rs. {price.price_per_kg || price.price || '0'}/{language === 'ne' ? 'केजी' : 'kg'}
                                        </p>
                                        <p style={{ margin: '5px 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                            {t('admin.marketPrices.buyingPriceHelp', language)}
                                        </p>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '15px' }}>
                                    <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                        {t('admin.marketPrices.updated', language)}: {(() => {
                                            const dateValue = price.quoted_at || price.date;
                                            if (!dateValue) return 'N/A';
                                            try {
                                                const date = new Date(dateValue);
                                                return isNaN(date.getTime()) ? 'N/A' : date.toLocaleDateString();
                                            } catch {
                                                return 'N/A';
                                            }
                                        })()}
                                        {price.set_by_name && ` ${language === 'ne' ? 'द्वारा' : 'by'} ${price.set_by_name}`}
                                    </p>
                                    <div style={{ display: 'flex', gap: '10px' }}>
                                        <button
                                            onClick={() => handleEdit(price)}
                                            style={{
                                                padding: '8px 15px',
                                                background: 'transparent',
                                                color: 'var(--primary)',
                                                border: '1px solid var(--primary)',
                                                borderRadius: '8px',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '5px',
                                                fontSize: '0.9rem'
                                            }}
                                        >
                                            <Edit size={16} />
                                            {t('admin.marketPrices.edit', language)}
                                        </button>
                                        <button
                                            onClick={() => handleDelete(price.id)}
                                            style={{
                                                padding: '8px 15px',
                                                background: 'transparent',
                                                color: '#d32f2f',
                                                border: '1px solid #d32f2f',
                                                borderRadius: '8px',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '5px',
                                                fontSize: '0.9rem'
                                            }}
                                        >
                                            <Trash2 size={16} />
                                            {t('admin.marketPrices.delete', language)}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default MarketPricesManagement;
