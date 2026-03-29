import { useMemo, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

const toISO = (d) => new Date(d).toISOString().slice(0, 10);

const sameMonth = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

export default function IrrigationCalendar({ logs = [], schedule = [] }) {
  const { language } = useLanguage();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const logSet = useMemo(() => new Set(logs.map((l) => l.logged_at?.slice(0, 10))), [logs]);
  const recSet = useMemo(() => new Set(schedule.filter((s) => s.recommended).map((s) => s.date)), [schedule]);

  const days = useMemo(() => {
    const first = new Date(cursor);
    const start = new Date(first);
    start.setDate(1);
    const weekday = start.getDay(); // 0=Sun
    start.setDate(start.getDate() - weekday);

    const out = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const iso = toISO(d);
      const inMonth = sameMonth(d, cursor);
      const irrigated = logSet.has(iso);
      const recommended = recSet.has(iso);
      const missed = recommended && !irrigated && iso < toISO(new Date());
      out.push({ d, iso, inMonth, irrigated, recommended, missed });
    }
    return out;
  }, [cursor, logSet, recSet]);

  const title = cursor.toLocaleDateString(language === 'ne' ? 'ne-NP' : 'en-GB', { month: 'long', year: 'numeric' });

  const color = (cell) => {
    if (cell.irrigated) return '#16a34a'; // green
    if (cell.missed) return '#dc2626'; // red
    if (cell.recommended) return '#2563eb'; // blue
    return 'transparent';
  };

  return (
    <div className="glass-card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <button
          type="button"
          aria-label={language === 'ne' ? 'अघिल्लो महिना' : 'Previous month'}
          onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
          style={{ minHeight: 44, minWidth: 44, borderRadius: 12, border: '1px solid var(--glass-border)', background: 'white' }}
        >
          ‹
        </button>
        <h3 style={{ margin: 0 }}>{title}</h3>
        <button
          type="button"
          aria-label={language === 'ne' ? 'अर्को महिना' : 'Next month'}
          onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
          style={{ minHeight: 44, minWidth: 44, borderRadius: 12, border: '1px solid var(--glass-border)', background: 'white' }}
        >
          ›
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, marginBottom: 8, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w) => (
          <div key={w} style={{ textAlign: 'center' }}>
            {language === 'ne' ? w : w}
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
        {days.map((cell) => (
          <div
            key={cell.iso}
            title={cell.iso}
            style={{
              minHeight: 44,
              borderRadius: 12,
              border: '1px solid var(--glass-border)',
              background: cell.inMonth ? 'white' : 'rgba(255,255,255,0.5)',
              opacity: cell.inMonth ? 1 : 0.6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            <span style={{ fontWeight: 700 }}>{cell.d.getDate()}</span>
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                bottom: 6,
                width: 10,
                height: 10,
                borderRadius: 999,
                background: color(cell),
              }}
            />
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 14, fontSize: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 10, height: 10, borderRadius: 999, background: '#16a34a', display: 'inline-block' }} />
          <span>{language === 'ne' ? 'सिँचाइ गरिएको' : 'Irrigated'}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 10, height: 10, borderRadius: 999, background: '#2563eb', display: 'inline-block' }} />
          <span>{language === 'ne' ? 'सिफारिस गरिएको' : 'Recommended'}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 10, height: 10, borderRadius: 999, background: '#dc2626', display: 'inline-block' }} />
          <span>{language === 'ne' ? 'छुटेको' : 'Missed'}</span>
        </div>
      </div>
    </div>
  );
}

