import { useState, useEffect } from 'react';
import { Droplets, CloudRain, Sprout, AlertCircle } from 'lucide-react';
import { getIrrigationRecommendation } from '../services/agriService';
import api from '../services/api';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';
import useOnlineStatus from '../hooks/useOnlineStatus';
import useSyncQueue from '../hooks/useSyncQueue';
import IrrigationCalendar from '../components/IrrigationCalendar';
import IrrigationLogForm from '../components/IrrigationLogForm';

const Irrigation = () => {
  const { language } = useLanguage();
  const isOnline = useOnlineStatus();
  const { addToQueue } = useSyncQueue();
  const [farms, setFarms] = useState([]);
  const [selectedFarm, setSelectedFarm] = useState(null);
  const [recommendation, setRecommendation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  const [schedule, setSchedule] = useState([]);

  useEffect(() => {
    fetchFarms();
    fetchLogs();
  }, []);

  const fetchFarms = async () => {
    try {
      // Assuming there's an endpoint to get user's farms
      // For now, we'll use a mock or create a simple form
      const response = await api.get('/api/farms');
      setFarms(response.data);
      if (response.data.length > 0) {
        setSelectedFarm(response.data[0].id);
      }
    } catch (error) {
      console.error('Failed to fetch farms', error);
      // If endpoint doesn't exist, show manual input option
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await api.get('/api/irrigation/logs/me');
      setLogs(res.data.data || []);
    } catch (e) {
      console.error('Failed to fetch irrigation logs', e);
    }
  };

  const fetchSchedule = async (farmId) => {
    try {
      const res = await api.get(`/api/irrigation/schedule/${farmId}`);
      setSchedule(res.data.schedule || []);
    } catch (e) {
      console.error('Failed to fetch irrigation schedule', e);
    }
  };

  useEffect(() => {
    if (selectedFarm) fetchSchedule(selectedFarm);
  }, [selectedFarm]);

  const handleGetRecommendation = async () => {
    if (!selectedFarm) {
      alert(language === 'ne' ? 'कृपया एउटा फार्म छान्नुहोस्।' : 'Please select a farm.');
      return;
    }

    setLoading(true);
    setRecommendation(null);

    try {
      const response = await getIrrigationRecommendation(selectedFarm);
      setRecommendation(response.data);
    } catch (error) {
      console.error('Failed to get recommendation', error);
      alert(language === 'ne' ? 'सिफारिस प्राप्त गर्न असफल भयो। कृपया पुनः प्रयास गर्नुहोस्।' : 'Failed to get irrigation recommendation. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateLog = async (payload) => {
    // If offline, queue it and show immediate success
    if (!isOnline) {
      await addToQueue({ url: '/api/irrigation/log', method: 'POST', body: payload });
      alert(language === 'ne' ? 'अफलाइन: लग क्युउमा राखियो। अनलाइन हुँदा सिङ्क हुनेछ।' : 'Offline: log queued and will sync when online.');
      // optimistic local add for calendar
      setLogs((prev) => [{ ...payload, logged_at: payload.logged_at }, ...prev]);
      return;
    }

    const res = await api.post('/api/irrigation/log', payload);
    if (res.data.success) {
      alert(language === 'ne' ? 'सिँचाइ लग सेभ भयो।' : 'Irrigation log saved.');
      fetchLogs();
    }
  };

  const getRecommendationIcon = (rec) => {
    if (!rec || !rec.logic_output) return <Droplets size={32} />;

    const recommendation = rec.logic_output.recommendation?.toLowerCase() || '';
    if (recommendation.includes('skip')) return <CloudRain size={32} color="#0284c7" />;
    if (recommendation.includes('check')) return <AlertCircle size={32} color="#f59e0b" />;
    return <Droplets size={32} color="var(--primary)" />;
  };

  const getRecommendationColor = (rec) => {
    if (!rec || !rec.logic_output) return 'var(--primary)';

    const recommendation = rec.logic_output.recommendation?.toLowerCase() || '';
    if (recommendation.includes('skip')) return '#0284c7';
    if (recommendation.includes('check')) return '#f59e0b';
    return 'var(--primary)';
  };

  return (
    <div className="agri-page" style={{ paddingBottom: '100px', paddingTop: '20px' }}>
      <h2 style={{ marginBottom: '20px' }}>{t('irrigation.title', language)}</h2>

      <IrrigationLogForm onSubmit={handleCreateLog} />

      <div style={{ marginBottom: '20px' }}>
        <IrrigationCalendar logs={logs} schedule={schedule} />
      </div>

      {/* Farm Selection */}
      <div className="glass-card" style={{ padding: '20px', marginBottom: '20px' }}>
        <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600' }}>
          {t('irrigation.selectFarm', language)}
        </label>
        {farms.length > 0 ? (
          <select
            value={selectedFarm || ''}
            onChange={(e) => setSelectedFarm(e.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '12px',
              border: '1px solid var(--glass-border)',
              fontSize: '1rem',
              background: 'white',
              marginBottom: '15px'
            }}
          >
            <option value="">{t('irrigation.selectFarm', language)}</option>
            {farms.map((farm) => (
              <option key={farm.id} value={farm.id}>
                {farm.location_name || `Farm ${farm.id}`}
              </option>
            ))}
          </select>
        ) : (
          <div style={{ padding: '20px', textAlign: 'center', background: '#fef3c7', borderRadius: '12px' }}>
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>
              {t('irrigation.noFarms', language)}
            </p>
          </div>
        )}

        <button
          onClick={handleGetRecommendation}
          className="btn-primary"
          disabled={loading || !selectedFarm}
          style={{
            opacity: !selectedFarm ? 0.5 : 1
          }}
        >
          {loading ? t('irrigation.analyzing', language) : t('irrigation.getRecommendation', language)}
        </button>
      </div>

      {/* Recommendation Result */}
      {recommendation && (
        <div className="glass-card" style={{
          padding: '25px',
          background: 'linear-gradient(135deg, #ffffff 0%, #e0f2fe 100%)',
          borderLeft: `5px solid ${getRecommendationColor(recommendation)}`
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '20px' }}>
            {getRecommendationIcon(recommendation)}
            <div>
              <h3 style={{ margin: 0, color: getRecommendationColor(recommendation) }}>
                {recommendation.logic_output?.recommendation || t('irrigation.recommendation', language)}
              </h3>
              <p style={{ margin: '5px 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Farm ID: {recommendation.farm_id}
              </p>
            </div>
          </div>

          <div style={{
            background: 'white',
            padding: '15px',
            borderRadius: '12px',
            marginBottom: '15px'
          }}>
            <p style={{ margin: 0, lineHeight: '1.6' }}>
              {recommendation.logic_output?.reason || 'No specific reason provided.'}
            </p>
          </div>

          {recommendation.logged_at && (
            <p style={{
              margin: 0,
              fontSize: '0.85rem',
              color: 'var(--text-muted)',
              textAlign: 'right'
            }}>
              {t('irrigation.generated', language)}: {new Date(recommendation.logged_at).toLocaleString(language === 'ne' ? 'ne-NP' : 'en-GB')}
            </p>
          )}
        </div>
      )}

      {/* Information Card */}
      <div className="glass-card" style={{ padding: '20px', marginTop: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'start', gap: '15px' }}>
          <Sprout size={24} color="var(--primary)" />
          <div>
            <h4 style={{ margin: '0 0 10px 0' }}>{t('irrigation.howItWorks', language)}</h4>
            <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-muted)', lineHeight: '1.8' }}>
              {t('irrigation.steps', language).map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Irrigation;

