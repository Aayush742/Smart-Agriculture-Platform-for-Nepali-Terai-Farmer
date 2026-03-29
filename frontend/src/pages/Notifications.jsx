import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Cloud, Droplets, TrendingUp, CheckCircle, Package } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../hooks/useAuth';
import { t } from '../utils/translations';

const Notifications = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    try {
      const response = await api.get('/api/notifications');
      setNotifications(response.data);
    } catch (error) {
      console.error('Failed to fetch notifications', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible') fetchNotifications();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [fetchNotifications]);

  const markAsRead = async (id) => {
    try {
      await api.put(`/api/notifications/${id}/read`);
      setNotifications(notifications.map(n =>
        n.id === id ? { ...n, status: 'read' } : n
      ));
    } catch (error) {
      console.error('Failed to mark as read', error);
    }
  };

  const handleNotificationClick = (notification) => {
    if (notification.status !== 'read') {
      markAsRead(notification.id);
    }

    if (notification.type === 'disease_warning') {
      let caseId = '';
      if (notification.source_ref && notification.source_ref.startsWith('disease_case:')) {
        caseId = notification.source_ref.split(':')[1];
      } else {
        const match = notification.content.match(/#(\d+)/);
        if (match) caseId = match[1];
      }
      if (user?.role === 'extension_officer' && caseId) {
        navigate(`/dashboard?caseId=${encodeURIComponent(caseId)}`);
        return;
      }
      navigate(`/disease-history${caseId ? `?id=${caseId}` : ''}`);
    } else if (notification.type === 'weather') {
      navigate('/weather');
    } else if (notification.type === 'irrigation') {
      navigate('/irrigation');
    } else if (notification.type === 'market') {
      navigate('/market');
    }
  };


  const getNotificationIcon = (type) => {
    switch (type) {
      case 'weather':
        return <Cloud size={20} color="#0284c7" />;
      case 'irrigation':
        return <Droplets size={20} color="var(--primary)" />;
      case 'market':
        return <TrendingUp size={20} color="#f59e0b" />;
      case 'order':
        return <Package size={20} color="#7c3aed" />;
      default:
        return <Bell size={20} color="var(--text-muted)" />;
    }
  };

  const getNotificationColor = (type) => {
    switch (type) {
      case 'weather':
        return '#0284c7';
      case 'irrigation':
        return 'var(--primary)';
      case 'market':
        return '#f59e0b';
      case 'order':
        return '#7c3aed';
      default:
        return 'var(--text-muted)';
    }
  };

  if (loading) {
    return (
      <div className="agri-page" style={{ paddingBottom: '100px', paddingTop: '20px' }}>
        <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
          <p>{t('notifications.loading', language)}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="agri-page" style={{ paddingBottom: '100px', paddingTop: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ margin: 0 }}>{t('notifications.title', language)}</h2>
        <Bell size={24} color="var(--primary)" />
      </div>

      {notifications.length === 0 ? (
        <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
          <CheckCircle size={48} color="var(--text-muted)" style={{ marginBottom: '15px', opacity: 0.5 }} />
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>{t('notifications.noNotifications', language)}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className="glass-card"
              style={{
                padding: '20px',
                borderLeft: `5px solid ${getNotificationColor(notification.type)}`,
                opacity: notification.status === 'read' ? 0.7 : 1,
                cursor: 'pointer'
              }}
              onClick={() => handleNotificationClick(notification)}
            >
              <div style={{ display: 'flex', gap: '15px', alignItems: 'start' }}>
                <div style={{
                  background: `${getNotificationColor(notification.type)}20`,
                  padding: '10px',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {getNotificationIcon(notification.type)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '8px' }}>
                    <span style={{
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      color: getNotificationColor(notification.type),
                      textTransform: 'uppercase'
                    }}>
                      {notification.type}
                    </span>
                    {notification.status !== 'read' && (
                      <div style={{
                        width: '10px',
                        height: '10px',
                        background: 'var(--primary)',
                        borderRadius: '50%'
                      }} />
                    )}
                  </div>
                  <p style={{ margin: '5px 0', lineHeight: '1.6' }}>
                    {notification.content}
                  </p>
                  <p style={{
                    margin: '8px 0 0 0',
                    fontSize: '0.75rem',
                    color: 'var(--text-muted)'
                  }}>
                    {new Date(notification.sent_at || notification.created_at).toLocaleString(language === 'ne' ? 'ne-NP' : 'en-GB')}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;

