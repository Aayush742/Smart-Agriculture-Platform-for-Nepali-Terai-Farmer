import { useState, useEffect } from 'react';
import { Search, ShoppingCart } from 'lucide-react';
import { getMarketPrices } from '../services/agriService';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { useLanguage } from '../contexts/LanguageContext';
import { t, getLocalizedCommodity } from '../utils/translations';
import LocationMapPicker from '../components/LocationMapPicker';

const Market = () => {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showSellModal, setShowSellModal] = useState(false);
  const [selectedCommodity, setSelectedCommodity] = useState(null);
  const [sellForm, setSellForm] = useState({
    quantity: '',
    unit: 'kg',
    location: null,
    phone: user?.phone || '',
  });

  useEffect(() => {
    fetchPrices();
  }, []);

  const fetchPrices = async () => {
    try {
      setLoading(true);
      const response = await getMarketPrices();
      setPrices(response.data);
    } catch (error) {
      console.error('Failed to fetch market prices', error);
      // Show user-friendly error message
      const errorMessage = error.response?.data?.message ||
        error.message ||
        t('market.loadError', language) ||
        'Failed to load market prices';
      alert(errorMessage);
      setPrices([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const handleSellClick = (item) => {
    if (user?.role !== 'farmer') {
      alert(t('market.farmerOnly', language));
      return;
    }
    setSelectedCommodity(item);
    setSellForm(prev => ({ ...prev, phone: user?.phone || '' }));
    setShowSellModal(true);
  };

  const handleSubmitSale = async (e) => {
    e.preventDefault();
    if (!sellForm.location || !sellForm.location.lat || !sellForm.location.lng) {
      alert('Please select a location on the map');
      return;
    }

    try {
      await api.post('/api/market/sell', {
        commodity: selectedCommodity.commodity_name,
        quantity: parseFloat(sellForm.quantity),
        unit: sellForm.unit,
        location: {
          lat: sellForm.location.lat,
          lng: sellForm.location.lng,
        },
        phone: sellForm.phone
      });

      alert(t('market.saleSuccess', language));
      setShowSellModal(false);
      setSellForm({ quantity: '', unit: 'kg', location: null, phone: '' });
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to submit sale request');
    }
  };

  const filteredPrices = prices.filter(item =>
    item.commodity_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.market_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="agri-page" style={{ paddingBottom: '100px', paddingTop: '20px' }}>
      <h2 style={{ marginBottom: '10px' }}>{t('market.title', language)}</h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: '20px', fontSize: '0.9rem' }}>
        {t('market.subtitle', language)}
      </p>

      {/* Search Bar */}
      <div className="glass-card" style={{ padding: '15px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Search size={20} color="var(--text-muted)" />
          <input
            type="text"
            placeholder={t('market.searchPlaceholder', language)}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: '1rem',
              color: 'var(--text)'
            }}
          />
        </div>
      </div>

      {loading ? (
        <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
          <p>{t('market.loading', language)}</p>
        </div>
      ) : (
        <>
          {/* Price List */}
          <div className="glass-card" style={{ padding: '5px 0', marginBottom: '20px' }}>
            {filteredPrices.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center' }}>
                <p style={{ color: 'var(--text-muted)' }}>{t('market.noData', language)}</p>
              </div>
            ) : (
              filteredPrices.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    gap: '15px',
                    padding: '15px',
                    borderBottom: idx === filteredPrices.length - 1 ? 'none' : '1px solid var(--glass-border)',
                    cursor: user?.role === 'farmer' ? 'pointer' : 'default'
                  }}
                  onClick={() => user?.role === 'farmer' && handleSellClick(item)}
                >
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={getLocalizedCommodity(item.commodity_name, language)}
                      onError={(e) => { e.target.style.display = 'none'; }}
                      style={{
                        width: '80px',
                        height: '80px',
                        objectFit: 'cover',
                        borderRadius: '8px',
                        border: '1px solid var(--glass-border)',
                        flexShrink: 0
                      }}
                    />
                  )}
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontWeight: '600', fontSize: '1rem' }}>
                      {getLocalizedCommodity(item.commodity_name, language)}
                    </p>
                    <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {item.market_name}
                    </p>
                    {item.description && (
                      <p style={{ margin: '8px 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                        {item.description}
                      </p>
                    )}
                  </div>
                  <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '15px', flexShrink: 0 }}>
                    <div>
                      <p style={{ margin: 0, fontWeight: '700', fontSize: '1.1rem', color: 'var(--text-dark)' }}>
                        Rs. {item.price_per_kg}/kg
                      </p>
                      <p style={{ margin: '4px 0 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {t('market.adminPrice', language)}
                      </p>
                    </div>
                    {user?.role === 'farmer' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSellClick(item);
                        }}
                        style={{
                          padding: '8px 16px',
                          background: 'var(--primary)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontWeight: '600'
                        }}
                      >
                        <ShoppingCart size={16} />
                        {t('market.sell', language)}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Sell Modal */}
          {showSellModal && selectedCommodity && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0,0,0,0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000
            }}>
              <div className="glass-card" style={{ padding: '30px', maxWidth: '400px', width: '90%' }}>
                <h3 style={{ marginBottom: '20px' }}>{t('market.sellTitle', language, { commodity: getLocalizedCommodity(selectedCommodity.commodity_name, language) })}</h3>
                <p style={{ marginBottom: '20px', color: 'var(--text-muted)' }}>
                  {t('market.priceLabel', language, { price: selectedCommodity.price_per_kg, unit: selectedCommodity.unit || 'kg' })}
                </p>
                <form onSubmit={handleSubmitSale}>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>
                      {t('market.quantityLabel', language, { unit: selectedCommodity.unit || 'kg' })}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={sellForm.quantity}
                      onChange={(e) => setSellForm({ ...sellForm, quantity: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '10px',
                        border: '1px solid var(--glass-border)',
                        borderRadius: '8px'
                      }}
                    />
                  </div>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>
                      {t('market.locationLabel', language)}
                    </label>
                    <LocationMapPicker
                      value={sellForm.location}
                      onChange={(location) => setSellForm({ ...sellForm, location })}
                    />
                    <div style={{ marginTop: '10px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                      {sellForm.location ? (
                        <>
                          <div>{t('market.latitude', language)}: {sellForm.location.lat.toFixed(5)}</div>
                          <div>{t('market.longitude', language)}: {sellForm.location.lng.toFixed(5)}</div>
                        </>
                      ) : (
                        <div>{t('market.pickOnMap', language)}</div>
                      )}
                    </div>
                  </div>
                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>
                      {t('market.contactNumberLabel', language)}
                    </label>
                    <input
                      type="tel"
                      required
                      value={sellForm.phone}
                      onChange={(e) => setSellForm({ ...sellForm, phone: e.target.value })}
                      placeholder={t('market.contactNumberPlaceholder', language)}
                      style={{
                        width: '100%',
                        padding: '10px',
                        border: '1px solid var(--glass-border)',
                        borderRadius: '8px'
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="submit"
                      disabled={!sellForm.location}
                      style={{
                        flex: 1,
                        padding: '12px',
                        background: 'var(--primary)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontWeight: '600',
                        opacity: sellForm.location ? 1 : 0.6
                      }}
                    >
                      {t('market.submitSale', language)}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowSellModal(false);
                        setSellForm({ quantity: '', unit: 'kg', location: null, phone: '' });
                      }}
                      style={{
                        padding: '12px 20px',
                        background: 'transparent',
                        color: 'var(--text)',
                        border: '1px solid var(--glass-border)',
                        borderRadius: '8px',
                        cursor: 'pointer'
                      }}
                    >
                      {t('market.cancel', language)}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Market;

