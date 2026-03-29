import { useState, useEffect } from 'react';
import { Cloud, Wind, Thermometer, CloudRain } from 'lucide-react';
import { getCurrentWeather, getForecast } from '../services/weatherService';
import { t } from '../utils/translations';
import { useLanguage } from '../contexts/LanguageContext';
import { weatherCodeToText } from '../utils/weatherCodeMap';

const Weather = () => {
  const { language } = useLanguage();
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lat, setLat] = useState(27.5); // Default Terai coordinates
  const [lon, setLon] = useState(85.3);

  useEffect(() => {
    // Try to get user's location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLat(position.coords.latitude);
          setLon(position.coords.longitude);
        },
        () => {
          console.log('Using default Terai coordinates');
        }
      );
    }
  }, []);

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        setLoading(true);
        const [currentRes, forecastRes] = await Promise.all([
          getCurrentWeather(lat, lon),
          getForecast(lat, lon),
        ]);
        setWeather(currentRes.data);
        setForecast(forecastRes.data);
        setError(null);
      } catch (err) {
        setError('Failed to fetch weather data. Please try again.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (lat && lon) {
      fetchWeather();
    }
  }, [lat, lon]);

  if (loading) {
    return (
      <div className="agri-page" style={{ paddingBottom: '100px', paddingTop: '20px' }}>
        <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
          <p>{t('weather.loading', language)}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="agri-page" style={{ paddingBottom: '100px', paddingTop: '20px' }}>
        <div className="glass-card" style={{ padding: '20px', background: '#fee2e2', color: '#b91c1c' }}>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  const currentData = weather?.data || {};
  const temp = currentData?.temperature ?? 0;
  const windSpeed = currentData?.windspeed ?? 0;
  const weatherText = weatherCodeToText(currentData?.weathercode);
  const daily = forecast?.daily || [];

  return (
    <div className="agri-page" style={{ paddingBottom: '100px', paddingTop: '20px' }}>
      <h2 style={{ marginBottom: '20px' }}>{t('weather.title', language)}</h2>

      {/* Current Weather Card */}
      <div className="glass-card" style={{
        padding: '25px',
        marginBottom: '20px',
        background: 'linear-gradient(135deg, #ffffff 0%, #e0f2fe 100%)',
        borderLeft: '5px solid var(--secondary)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.3rem' }}>{t('weather.currentWeather', language)}</h3>
            <p style={{ margin: '5px 0 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              {weatherText}
            </p>
          </div>
          <Cloud size={40} color="var(--primary)" />
        </div>

        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <h1 style={{ fontSize: '3.5rem', margin: 0, color: 'var(--primary)' }}>{Math.round(temp)}°C</h1>
          <p style={{ margin: '5px 0', color: 'var(--text-muted)' }}>{t('weather.temperature', language)}</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Wind size={24} color="#0284c7" />
            <div>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{t('weather.windSpeed', language)}</p>
              <p style={{ margin: 0, fontWeight: 'bold' }}>{windSpeed} km/h</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <CloudRain size={24} color="#0284c7" />
            <div>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{t('weather.codeLabel', language)}</p>
              <p style={{ margin: 0, fontWeight: 'bold' }}>{currentData?.weathercode ?? '-'}</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Thermometer size={24} color="#0284c7" />
            <div>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{t('weather.feelsLike', language)}</p>
              <p style={{ margin: 0, fontWeight: 'bold' }}>{Math.round(temp)}°C</p>
            </div>
          </div>
        </div>
      </div>

      {/* 7-Day Forecast */}
      {daily.length > 0 && (
        <div className="glass-card" style={{ padding: '20px' }}>
          <h3 style={{ marginBottom: '15px' }}>{t('weather.forecast7Day', language) || '7-Day Forecast'}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {daily.slice(0, 7).map((d, idx) => (
              <div
                key={idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '110px 1fr auto',
                  gap: '10px',
                  alignItems: 'center',
                  padding: '10px 8px',
                  borderBottom: idx === 6 ? 'none' : '1px solid var(--glass-border)',
                }}
              >
                <div style={{ fontWeight: 700 }}>
                  {new Date(d.date).toLocaleDateString(language === 'ne' ? 'ne-NP' : 'en-GB', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })}
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  {weatherCodeToText(d.weathercode)}
                  {d.precipitation_mm != null ? ` • ${Math.round(Number(d.precipitation_mm) * 10) / 10}mm` : ''}
                </div>
                <div style={{ fontWeight: 800 }}>
                  {d.temp_min != null && d.temp_max != null
                    ? `${Math.round(d.temp_min)}° / ${Math.round(d.temp_max)}°`
                    : '--'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Weather;

