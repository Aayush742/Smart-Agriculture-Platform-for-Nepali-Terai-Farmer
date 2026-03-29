import { useState, useEffect } from 'react';
import { Package, MapPin, Phone, User, Clock, CheckCircle, XCircle, Truck, RefreshCcw } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';
import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import { Icon } from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

const adminMapMarkerIcon = new Icon({
    iconUrl: markerIcon,
    iconRetinaUrl: markerIcon2x,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
});

const SaleRequests = () => {
    const { language } = useLanguage();
    const [saleRequests, setSaleRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [statusNotes, setStatusNotes] = useState('');

    useEffect(() => {
        fetchSaleRequests();
    }, []);

    const fetchSaleRequests = async () => {
        try {
            setLoading(true);
            const response = await api.get('/api/market/sale-requests');
            setSaleRequests(response.data);
        } catch (error) {
            console.error('Failed to fetch sale requests', error);
            alert(language === 'ne' ? 'बिक्री अनुरोधहरू लोड गर्न असफल भयो' : 'Failed to load sale requests');
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (requestId, newStatus) => {
        try {
            await api.put(`/api/market/sale-requests/${requestId}/status`, {
                status: newStatus,
                admin_notes: statusNotes
            });
            alert(language === 'ne' ? `बिक्री अनुरोध ${newStatus === 'approved' ? 'स्वीकृत' : newStatus === 'collected' ? 'संकलन' : 'रद्द'} सफलतापूर्वक गरियो` : `Sale request ${newStatus} successfully`);
            setSelectedRequest(null);
            setStatusNotes('');
            fetchSaleRequests();
        } catch (error) {
            alert(error.response?.data?.message || 'Failed to update status');
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'pending': return '#ffa000';
            case 'approved': return '#1976d2';
            case 'collected': return '#2e7d32';
            case 'cancelled': return '#d32f2f';
            default: return '#757575';
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'pending': return <Clock size={18} />;
            case 'approved': return <CheckCircle size={18} />;
            case 'collected': return <Truck size={18} />;
            case 'cancelled': return <XCircle size={18} />;
            default: return <Package size={18} />;
        }
    };

    const getRequestCoords = (request) => {
        const lat = Number(request?.lat);
        const lng = Number(request?.lng);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
            return { lat, lng };
        }

        // Fallback for legacy records: "Pinned location (26.66647, 87.70255)"
        const text = String(request?.collection_address || '');
        const match = text.match(/\((-?\d+(\.\d+)?)\s*,\s*(-?\d+(\.\d+)?)\)/);
        if (match) {
            const parsedLat = Number(match[1]);
            const parsedLng = Number(match[3]);
            if (Number.isFinite(parsedLat) && Number.isFinite(parsedLng)) {
                return { lat: parsedLat, lng: parsedLng };
            }
        }
        return null;
    };

    if (loading) {
        return (
            <div className="agri-page" style={{ paddingBottom: '100px', paddingTop: '20px' }}>
                <p style={{ textAlign: 'center', padding: '40px' }}>{language === 'ne' ? 'बिक्री अनुरोधहरू लोड हुँदैछ...' : 'Loading sale requests...'}</p>
            </div>
        );
    }

    return (
        <div className="agri-page" style={{ paddingBottom: '100px', paddingTop: '20px' }}>
            <header style={{ marginBottom: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Package size={28} color="var(--primary)" /> {t('admin.saleRequests.title', language)}
                    </h2>
                    <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                        {t('admin.saleRequests.subtitle', language)}
                    </p>
                </div>
                <button
                    onClick={fetchSaleRequests}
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
                    {t('admin.saleRequests.refresh', language)}
                </button>
            </header>

            {saleRequests.length === 0 ? (
                <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
                    <Package size={48} color="var(--text-muted)" style={{ marginBottom: '15px' }} />
                    <p style={{ color: 'var(--text-muted)' }}>{t('admin.saleRequests.noRequests', language)}</p>
                </div>
            ) : (
                <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
                    {saleRequests.map((request, idx) => {
                        const coords = getRequestCoords(request);
                        return (
                        <div
                            key={request.id}
                            style={{
                                padding: '20px',
                                borderBottom: idx === saleRequests.length - 1 ? 'none' : '1px solid var(--glass-border)',
                                cursor: 'pointer',
                                background: selectedRequest?.id === request.id ? '#f8fafc' : 'transparent'
                            }}
                            onClick={() => {
                                setSelectedRequest(selectedRequest?.id === request.id ? null : request);
                                setStatusNotes(request.admin_notes || '');
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                                        <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{request.commodity}</h3>
                                        <span
                                            style={{
                                                padding: '4px 12px',
                                                borderRadius: '20px',
                                                background: getStatusColor(request.status) + '20',
                                                color: getStatusColor(request.status),
                                                fontSize: '0.75rem',
                                                fontWeight: '600',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '5px',
                                                textTransform: 'capitalize'
                                            }}
                                        >
                                            {getStatusIcon(request.status)}
                                            {language === 'ne' ? t(`admin.saleRequests.status${request.status.charAt(0).toUpperCase() + request.status.slice(1)}`, language) : request.status}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', marginBottom: '10px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.9rem' }}>
                                            <User size={16} color="var(--text-muted)" />
                                            <span style={{ color: 'var(--text-muted)' }}>{request.farmer_name}</span>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.9rem' }}>
                                            <Phone size={16} color="var(--text-muted)" />
                                            <span style={{ color: 'var(--text-muted)' }}>{request.farmer_phone}</span>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', marginTop: '10px' }}>
                                        <div>
                                            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{t('admin.saleRequests.quantity', language)}</p>
                                            <p style={{ margin: '4px 0 0 0', fontWeight: '600' }}>
                                                {request.quantity} {request.unit}
                                            </p>
                                        </div>
                                        <div>
                                            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{t('admin.saleRequests.pricePerUnit', language)} {request.unit}</p>
                                            <p style={{ margin: '4px 0 0 0', fontWeight: '600' }}>
                                                Rs. {request.expected_price_per_unit && !isNaN(request.expected_price_per_unit) 
                                                    ? parseFloat(request.expected_price_per_unit).toFixed(2) 
                                                    : 'N/A'}
                                            </p>
                                        </div>
                                        <div>
                                            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{t('admin.saleRequests.totalAmount', language)}</p>
                                            <p style={{ margin: '4px 0 0 0', fontWeight: '700', color: 'var(--primary)', fontSize: '1.1rem' }}>
                                                Rs. {request.total_expected_amount && !isNaN(request.total_expected_amount) 
                                                    ? parseFloat(request.total_expected_amount).toFixed(2) 
                                                    : (request.expected_price_per_unit && request.quantity && !isNaN(request.expected_price_per_unit) && !isNaN(request.quantity)
                                                        ? (parseFloat(request.expected_price_per_unit) * parseFloat(request.quantity)).toFixed(2)
                                                        : 'N/A')}
                                            </p>
                                        </div>
                                    </div>
                                    <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <MapPin size={16} color="var(--text-muted)" />
                                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                            {request.collection_address}
                                        </span>
                                    </div>
                                    {coords && (
                                        <div style={{ marginTop: '6px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                            {language === 'ne' ? 'निर्देशांक' : 'Coordinates'}: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                                        </div>
                                    )}
                                    <p style={{ margin: '8px 0 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                        {t('admin.saleRequests.requestedAt', language)}: {new Date(request.created_at).toLocaleString()}
                                    </p>
                                </div>
                            </div>

                            {selectedRequest?.id === request.id && (
                                <div style={{
                                    marginTop: '20px',
                                    padding: '15px',
                                    background: 'white',
                                    borderRadius: '8px',
                                    border: '1px solid var(--glass-border)'
                                }}>
                                    <h4 style={{ marginTop: 0, marginBottom: '15px' }}>{t('admin.saleRequests.updateStatus', language)}</h4>
                                    <div style={{ marginBottom: '15px' }}>
                                        <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600', fontSize: '0.9rem' }}>
                                            {t('admin.saleRequests.adminNotes', language)}
                                        </label>
                                        <textarea
                                            value={statusNotes}
                                            onChange={(e) => setStatusNotes(e.target.value)}
                                            placeholder={t('admin.saleRequests.placeholderNotes', language)}
                                            rows="3"
                                            style={{
                                                width: '100%',
                                                padding: '10px',
                                                border: '1px solid var(--glass-border)',
                                                borderRadius: '8px',
                                                fontSize: '0.9rem',
                                                resize: 'vertical'
                                            }}
                                        />
                                    </div>
                                    {coords && (
                                        <div style={{ marginBottom: '15px' }}>
                                            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '0.9rem' }}>
                                                {language === 'ne' ? 'संकलन स्थान (नक्सा)' : 'Collection Location (Map)'}
                                            </label>
                                            <div style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--glass-border)' }}>
                                                <MapContainer
                                                    center={[coords.lat, coords.lng]}
                                                    zoom={14}
                                                    style={{ height: '220px', width: '100%' }}
                                                    scrollWheelZoom
                                                >
                                                    <TileLayer
                                                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                                    />
                                                    <Marker
                                                        position={[coords.lat, coords.lng]}
                                                        icon={adminMapMarkerIcon}
                                                    />
                                                </MapContainer>
                                            </div>
                                        </div>
                                    )}
                                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                        {request.status === 'pending' && (
                                            <>
                                                <button
                                                    onClick={() => handleStatusUpdate(request.id, 'approved')}
                                                    style={{
                                                        padding: '10px 20px',
                                                        background: '#1976d2',
                                                        color: 'white',
                                                        border: 'none',
                                                        borderRadius: '8px',
                                                        cursor: 'pointer',
                                                        fontWeight: '600',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '5px'
                                                    }}
                                                >
                                                    <CheckCircle size={16} />
                                                    {t('admin.saleRequests.approve', language)}
                                                </button>
                                                <button
                                                    onClick={() => handleStatusUpdate(request.id, 'cancelled')}
                                                    style={{
                                                        padding: '10px 20px',
                                                        background: '#d32f2f',
                                                        color: 'white',
                                                        border: 'none',
                                                        borderRadius: '8px',
                                                        cursor: 'pointer',
                                                        fontWeight: '600',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '5px'
                                                    }}
                                                >
                                                    <XCircle size={16} />
                                                    {t('admin.saleRequests.cancel', language)}
                                                </button>
                                            </>
                                        )}
                                        {request.status === 'approved' && (
                                            <button
                                                onClick={() => handleStatusUpdate(request.id, 'collected')}
                                                style={{
                                                    padding: '10px 20px',
                                                    background: '#2e7d32',
                                                    color: 'white',
                                                    border: 'none',
                                                    borderRadius: '8px',
                                                    cursor: 'pointer',
                                                    fontWeight: '600',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '5px'
                                                }}
                                            >
                                                <Truck size={16} />
                                                {t('admin.saleRequests.markCollected', language)}
                                            </button>
                                        )}
                                        {request.admin_notes && (
                                            <div style={{
                                                width: '100%',
                                                marginTop: '10px',
                                                padding: '10px',
                                                background: '#f8fafc',
                                                borderRadius: '8px',
                                                fontSize: '0.85rem'
                                            }}>
                                                <strong>Admin Notes:</strong> {request.admin_notes}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )})}
                </div>
            )}
        </div>
    );
};

export default SaleRequests;

