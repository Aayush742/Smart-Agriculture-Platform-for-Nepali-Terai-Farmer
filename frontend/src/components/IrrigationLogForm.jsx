import { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';

export default function IrrigationLogForm({ onSubmit, defaultDate }) {
  const { language } = useLanguage();
  const [loggedAt, setLoggedAt] = useState(defaultDate || new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState('other');
  const [notes, setNotes] = useState('');

  const submit = (e) => {
    e.preventDefault();
    onSubmit?.({ logged_at: loggedAt, method, notes });
  };

  return (
    <form onSubmit={submit} className="glass-card" style={{ padding: '20px', marginBottom: '20px' }}>
      <h3 style={{ marginTop: 0 }}>{language === 'ne' ? 'सिँचाइ लग' : 'Irrigation Log'}</h3>

      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: 6 }}>
        {language === 'ne' ? 'मिति' : 'Date'}
      </label>
      <input
        type="date"
        value={loggedAt}
        onChange={(e) => setLoggedAt(e.target.value)}
        aria-label={language === 'ne' ? 'सिँचाइ मिति' : 'Irrigation date'}
        style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid var(--glass-border)', minHeight: 44 }}
        required
      />

      <div style={{ height: 12 }} />

      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: 6 }}>
        {language === 'ne' ? 'विधि' : 'Method'}
      </label>
      <select
        value={method}
        onChange={(e) => setMethod(e.target.value)}
        aria-label={language === 'ne' ? 'सिँचाइ विधि' : 'Irrigation method'}
        style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid var(--glass-border)', background: 'white', minHeight: 44 }}
      >
        <option value="drip">{language === 'ne' ? 'ड्रिप' : 'Drip'}</option>
        <option value="sprinkler">{language === 'ne' ? 'स्प्रिंकलर' : 'Sprinkler'}</option>
        <option value="flood">{language === 'ne' ? 'फ्लड' : 'Flood'}</option>
        <option value="other">{language === 'ne' ? 'अन्य' : 'Other'}</option>
      </select>

      <div style={{ height: 12 }} />

      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: 6 }}>
        {language === 'ne' ? 'टिप्पणी (ऐच्छिक)' : 'Notes (optional)'}
      </label>
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        aria-label={language === 'ne' ? 'सिँचाइ टिप्पणी' : 'Irrigation notes'}
        rows={3}
        style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid var(--glass-border)', minHeight: 44 }}
        placeholder={language === 'ne' ? 'उदाहरण: आज बिहान सिँचाइ गरियो' : 'Example: irrigated in the morning'}
      />

      <div style={{ height: 14 }} />

      <button className="btn-primary" type="submit" aria-label={language === 'ne' ? 'लग सेभ गर्नुहोस्' : 'Save log'}>
        {language === 'ne' ? 'लग सेभ गर्नुहोस्' : 'Save Log'}
      </button>

      <p style={{ marginTop: 10, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        {t('common.onlineSync', language)}
      </p>
    </form>
  );
}

