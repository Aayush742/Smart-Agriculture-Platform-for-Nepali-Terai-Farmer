import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';

const LanguageToggle = ({ size = 'md', variant = 'switch' }) => {
  const { language, toggleLanguage } = useLanguage();

  if (variant === 'switch') {
    const isNepali = language === 'ne';
    const compact = size === 'sm';
    return (
      <button
        type="button"
        className={`lang-switch ${compact ? 'sm' : ''}`}
        onClick={toggleLanguage}
        aria-label={isNepali ? 'Switch to English' : 'Switch to Nepali'}
      >
        <span className={`lang-label ${isNepali ? 'active' : ''}`}>{t('common.nepali', language)}</span>
        <span className={`lang-track ${isNepali ? 'left' : 'right'}`}>
          <span className="lang-knob" />
        </span>
        <span className={`lang-label ${!isNepali ? 'active' : ''}`}>{t('common.english', language)}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label={language === 'en' ? 'Switch to Nepali' : 'Switch to English'}
      style={{
        background: 'transparent',
        color: 'var(--primary)',
        border: '2px solid var(--primary)',
        borderRadius: 18,
        padding: '6px 12px',
        fontWeight: 'bold',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        minHeight: 44,
      }}
    >
      <span>{language === 'en' ? t('common.nepali', language) : t('common.english', language)}</span>
    </button>
  );
};

export default LanguageToggle;

