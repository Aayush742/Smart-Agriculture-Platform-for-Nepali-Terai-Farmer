import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    ChevronLeft, Calendar, User, Clipboard,
    CheckCircle, Clock, AlertCircle, FileText, Image as ImageIcon
} from 'lucide-react';
import api, { API_URL } from '../services/api';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';

const resolveImageUrl = (path) => {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    let cleanPath = path;
    if (!path.startsWith('/') && !path.startsWith('uploads/')) {
        cleanPath = `/uploads/${path}`;
    } else if (path.startsWith('uploads/')) {
        cleanPath = `/${path}`;
    } else if (path.startsWith('/') && !path.startsWith('/uploads/')) {
        cleanPath = `/uploads${path}`;
    }
    return `${API_URL}${cleanPath}`;
};

const FarmerDiseaseHistory = () => {
    const { language } = useLanguage();
    const navigate = useNavigate();
    const location = useLocation();
    const queryParams = new URLSearchParams(location.search);
    const initialCaseId = queryParams.get('id');

    const [cases, setCases] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedCase, setSelectedCase] = useState(null);

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const res = await api.get('/api/disease/my-cases');
                setCases(res.data.data);

                if (initialCaseId) {
                    const found = res.data.data.find(c => c.id === parseInt(initialCaseId));
                    if (found) setSelectedCase(found);
                }
            } catch (err) {
                console.error('Failed to fetch disease history', err);
            } finally {
                setLoading(false);
            }
        };
        fetchHistory();
    }, [initialCaseId]);

    const getStatusLabel = (status) => {
        if (status === 'resolved') return language === 'ne' ? 'समाधान' : 'Resolved';
        return language === 'ne' ? 'प्रतीक्षामा' : 'Pending';
    };

    if (loading) return <div className="agri-page" style={{ padding: '40px', textAlign: 'center' }}>Loading...</div>;

    return (
        <div className="agri-page" style={{ paddingBottom: '100px', paddingTop: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '25px' }}>
                <button
                    onClick={() => navigate('/disease')}
                    style={{ border: 'none', background: '#f1f5f9', padding: '8px', borderRadius: '50%', cursor: 'pointer' }}
                >
                    <ChevronLeft size={20} />
                </button>
                <h2 style={{ margin: 0 }}>{language === 'ne' ? 'रोग उपचार इतिहास' : 'Disease Treatment History'}</h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: selectedCase ? '1fr 1.5fr' : '1fr', gap: '20px' }}>
                {/* List Section */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {cases.length === 0 ? (
                        <div className="glass-card" style={{ padding: '30px', textAlign: 'center' }}>
                            <Clipboard size={40} color="#cbd5e1" style={{ marginBottom: '10px' }} />
                            <p style={{ color: 'var(--text-muted)' }}>{language === 'ne' ? 'कुनै इतिहास भेटिएन' : 'No history found'}</p>
                        </div>
                    ) : (
                        cases.map(c => (
                            <div
                                key={c.id}
                                onClick={() => setSelectedCase(c)}
                                className="glass-card"
                                style={{
                                    padding: '15px',
                                    cursor: 'pointer',
                                    border: selectedCase?.id === c.id ? '2px solid var(--primary)' : '1px solid var(--glass-border)',
                                    background: selectedCase?.id === c.id ? '#f0fdf4' : '#fff'
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div style={{ fontWeight: 'bold' }}>#{c.id} - {c.crop_name || (language === 'ne' ? 'अज्ञात बाली' : 'Unknown Crop')}</div>
                                    <div style={{
                                        fontSize: '0.7rem',
                                        padding: '2px 8px',
                                        borderRadius: '10px',
                                        background: c.status === 'resolved' ? '#dcfce7' : '#f1f5f9',
                                        color: c.status === 'resolved' ? '#166534' : '#64748b'
                                    }}>
                                        {getStatusLabel(c.status)}
                                    </div>
                                </div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '5px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                    <Calendar size={12} /> {new Date(c.created_at).toLocaleDateString()}
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Detail Section */}
                {selectedCase && (
                    <div className="glass-card" style={{ padding: '25px', height: 'fit-content' }}>
                        <h3 style={{ marginTop: 0, borderBottom: '1px solid #eee', paddingBottom: '15px' }}>
                            {language === 'ne' ? 'केस विवरण' : 'Case Detail'} #{selectedCase.id}
                        </h3>

                        {selectedCase.image_url && (
                            <div style={{ marginBottom: '20px' }}>
                                <img
                                    src={resolveImageUrl(selectedCase.image_url)}
                                    alt="Scan"
                                    style={{ width: '100%', maxHeight: '300px', objectFit: 'cover', borderRadius: '12px' }}
                                />
                            </div>
                        )}

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '25px' }}>
                            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px' }}>
                                <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '4px' }}>AI DIAGNOSIS</div>
                                <div style={{ fontWeight: 'bold' }}>{selectedCase.diagnosis?.disease || 'Unknown'}</div>
                            </div>
                            <div style={{ background: selectedCase.status === 'resolved' ? '#f0fdf4' : '#fff7ed', padding: '12px', borderRadius: '10px' }}>
                                <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '4px' }}>OFFICER STATUS</div>
                                <div style={{ fontWeight: 'bold', color: selectedCase.status === 'resolved' ? '#16a34a' : '#d97706' }}>
                                    {selectedCase.status === 'resolved' ? (language === 'ne' ? 'समाधान गरियो' : 'Resolved') : (language === 'ne' ? 'प्रक्रियामा' : 'In Progress')}
                                </div>
                            </div>
                        </div>

                        {selectedCase.status === 'resolved' ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                <div style={{ background: 'var(--primary-light)', padding: '15px', borderRadius: '12px', border: '1px solid var(--primary)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: 'var(--primary)', fontWeight: 'bold' }}>
                                        <User size={18} /> {language === 'ne' ? 'विशेषज्ञ सल्लाह' : 'Expert Advice'} {selectedCase.officer_name && `(${selectedCase.officer_name})`}
                                    </div>
                                    <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>{selectedCase.expert_diagnosis?.disease || selectedCase.diagnosis?.disease}</div>
                                    <p style={{ margin: 0, fontSize: '0.9rem', whiteSpace: 'pre-wrap' }}>{selectedCase.resolution_notes}</p>
                                </div>

                                <div>
                                    <h4 style={{ margin: '0 0 10px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <AlertCircle size={18} color="var(--primary)" /> {language === 'ne' ? 'उपचार योजना' : 'Treatment Plan'}
                                    </h4>
                                    <div style={{ padding: '15px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', fontSize: '0.9rem' }}>
                                        {selectedCase.treatment_plan || (language === 'ne' ? 'कुनै विशेष योजना दिइएको छैन।' : 'No specific plan provided.')}
                                    </div>
                                </div>

                                <div>
                                    <h4 style={{ margin: '0 0 10px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <CheckCircle size={18} color="#16a34a" /> {language === 'ne' ? 'रोकथाम सल्लाह' : 'Prevention Advice'}
                                    </h4>
                                    <div style={{ padding: '15px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', fontSize: '0.9rem' }}>
                                        {selectedCase.prevention_advice || (language === 'ne' ? 'कुनै सल्लाह उपलब्ध छैन।' : 'No advice available.')}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div style={{ padding: '20px', textAlign: 'center', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #cbd5e1' }}>
                                <Clock size={32} color="#94a3b8" style={{ marginBottom: '10px' }} />
                                <p style={{ margin: 0, color: '#475569' }}>
                                    {language === 'ne' ? 'तपाईंको केस विशेषज्ञद्वारा समीक्षा भइरहेको छ।' : 'Your case is being reviewed by an expert.'}
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default FarmerDiseaseHistory;
