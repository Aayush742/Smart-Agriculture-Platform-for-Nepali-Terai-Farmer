import { useEffect, useState } from 'react';
import api from '../services/api';
import { useLanguage } from '../contexts/LanguageContext';

const Toggle = ({ checked, onChange, label, sublabel }) => (
  <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '12px 0' }}>
    <div>
      <div style={{ fontWeight: 700 }}>{label}</div>
      {sublabel ? <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 2 }}>{sublabel}</div> : null}
    </div>
    <input
      type="checkbox"
      checked={!!checked}
      onChange={(e) => onChange(e.target.checked)}
      aria-label={label}
      style={{ width: 44, height: 24 }}
    />
  </label>
);

export default function NotificationPreferences() {
  const { language } = useLanguage();
  const [prefs, setPrefs] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const res = await api.get('/api/notifications/preferences');
    setPrefs(res.data.data);
  };

  useEffect(() => {
    load();
  }, []);

  const update = async (patch) => {
    setSaving(true);
    try {
      const res = await api.put('/api/notifications/preferences', patch);
      setPrefs(res.data.data);
    } finally {
      setSaving(false);
    }
  };

  if (!prefs) {
    return (
      <div className="glass-card" style={{ padding: '20px' }}>
        {language === 'ne' ? 'लोड हुँदैछ...' : 'Loading...'}
      </div>
    );
  }

  return (
    <div className="glass-card" style={{ padding: '20px' }}>
      <h3 style={{ marginTop: 0, marginBottom: '10px' }}>
        {language === 'ne' ? 'सूचना सेटिङ' : 'Notification Settings'}
      </h3>
      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 10 }}>
        {saving ? (language === 'ne' ? 'सेभ हुँदैछ...' : 'Saving...') : (language === 'ne' ? 'सूचनाहरू खोल्नुहोस्/बन्द गर्नुहोस्' : 'Enable/disable alert types')}
      </div>

      <Toggle
        checked={prefs.weather_enabled}
        onChange={(v) => update({ weather_enabled: v })}
        label={language === 'ne' ? '🌧 मौसम अलर्ट' : '🌧 Weather Alerts'}
        sublabel={language === 'ne' ? 'अत्यधिक मौसमको सूचना' : 'Extreme weather notifications'}
      />
      <hr style={{ opacity: 0.12 }} />
      <Toggle
        checked={prefs.disease_enabled}
        onChange={(v) => update({ disease_enabled: v })}
        label={language === 'ne' ? '🌿 रोग चेतावनी' : '🌿 Disease Warnings'}
        sublabel={language === 'ne' ? 'रोगसम्बन्धी सूचना' : 'Disease-related notifications'}
      />
      <hr style={{ opacity: 0.12 }} />
      <Toggle
        checked={prefs.irrigation_enabled}
        onChange={(v) => update({ irrigation_enabled: v })}
        label={language === 'ne' ? '💧 सिँचाइ सम्झना' : '💧 Irrigation Reminders'}
        sublabel={language === 'ne' ? 'सिँचाइ सिफारिस/स्मरण' : 'Irrigation advice and reminders'}
      />
      <hr style={{ opacity: 0.12 }} />
      <Toggle
        checked={prefs.market_enabled}
        onChange={(v) => update({ market_enabled: v })}
        label={language === 'ne' ? '📈 बजार मूल्य' : '📈 Market Updates'}
        sublabel={language === 'ne' ? 'बजार मूल्य सम्बन्धी सूचना' : 'Market price notifications'}
      />
      <hr style={{ opacity: 0.12 }} />
      <Toggle
        checked={prefs.sms_critical_enabled}
        onChange={(v) => update({ sms_critical_enabled: v })}
        label={language === 'ne' ? '📱 SMS अलर्ट' : '📱 SMS Alerts'}
        sublabel={language === 'ne' ? 'महत्वपूर्ण अलर्ट SMS मार्फत' : 'Send critical alerts via SMS'}
      />
    </div>
  );
}

