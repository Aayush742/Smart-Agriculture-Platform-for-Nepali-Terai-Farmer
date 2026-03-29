import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Button from '../components/Button';
import { LogIn } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';
import LanguageToggle from '../components/LanguageToggle';

const Login = () => {
    const [phoneOrEmail, setPhoneOrEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const { login } = useAuth();
    const { language } = useLanguage();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setFieldErrors({});

        try {
            await login(phoneOrEmail, password);
            navigate('/');
        } catch (err) {
            // Handle validation errors
            if (err.response?.data?.errors && Array.isArray(err.response.data.errors)) {
                const errors = {};
                err.response.data.errors.forEach(error => {
                    errors[error.field] = error.message;
                });
                setFieldErrors(errors);
                setError(t('auth.fixErrors', language));
            } else {
                setError(err.response?.data?.message || t('auth.errorGeneric', language));
            }
        }
    };

    const clearFieldError = (fieldName) => {
        if (fieldErrors[fieldName]) {
            setFieldErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[fieldName];
                return newErrors;
            });
        }
    };

    return (
        <div className="agri-page" style={{ minHeight: '80vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', marginTop: '50px' }}>
            <div className="glass-card" style={{ padding: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' }}>
                    <LanguageToggle />
                </div>

                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{ background: 'var(--primary)', width: '60px', height: '60px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                        <img
                            src="/logo.png"
                            alt="Smart Agriculture Platform"
                            style={{ width: 44, height: 44, objectFit: 'contain' }}
                        />
                    </div>
                    <h2>{t('auth.loginTitle', language)}</h2>
                    <p style={{ color: 'var(--text-muted)' }}>{t('auth.loginSubtitle', language)}</p>
                </div>

                {error && (
                    <div style={{
                        background: '#fee',
                        border: '1px solid #fcc',
                        borderRadius: '8px',
                        padding: '12px',
                        marginBottom: '1rem',
                        color: '#c33'
                    }}>
                        <strong>{error}</strong>
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '1.2rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: '500' }}>
                            {t('auth.phoneEmailLabel', language)} <span style={{ color: 'red' }}>*</span>
                        </label>
                        <input
                            type="text"
                            value={phoneOrEmail}
                            onChange={(e) => {
                                setPhoneOrEmail(e.target.value);
                                clearFieldError('phoneOrEmail');
                            }}
                            placeholder={language === 'ne' ? '98XXXXXXXX वा example@email.com' : '98XXXXXXXX or example@email.com'}
                            required
                            aria-label={t('auth.phoneEmailLabel', language)}
                            style={{
                                width: '100%',
                                padding: '12px 16px',
                                borderRadius: '12px',
                                border: fieldErrors.phoneOrEmail ? '2px solid #d32f2f' : '1px solid var(--glass-border)',
                                background: 'var(--white)',
                                fontSize: '1rem',
                                outline: 'none'
                            }}
                        />
                        {fieldErrors.phoneOrEmail && (
                            <p style={{ color: '#d32f2f', fontSize: '0.85rem', margin: '5px 0 0 0' }}>{fieldErrors.phoneOrEmail}</p>
                        )}
                    </div>

                    <div style={{ marginBottom: '1.2rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: '500' }}>
                            {t('auth.passwordLabel', language)} <span style={{ color: 'red' }}>*</span>
                        </label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => {
                                setPassword(e.target.value);
                                clearFieldError('password');
                            }}
                            placeholder="••••••••"
                            required
                            aria-label={t('auth.passwordLabel', language)}
                            style={{
                                width: '100%',
                                padding: '12px 16px',
                                borderRadius: '12px',
                                border: fieldErrors.password ? '2px solid #d32f2f' : '1px solid var(--glass-border)',
                                background: 'var(--white)',
                                fontSize: '1rem',
                                outline: 'none'
                            }}
                        />
                        {fieldErrors.password && (
                            <p style={{ color: '#d32f2f', fontSize: '0.85rem', margin: '5px 0 0 0' }}>{fieldErrors.password}</p>
                        )}
                    </div>
                    <Button type="submit" variant="primary">
                        <LogIn size={20} /> {t('auth.loginBtn', language)}
                    </Button>
                </form>

                <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.9rem' }}>
                    {t('auth.noAccount', language)} <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 'bold' }}>{t('common.register', language)}</Link>
                </p>
            </div>
        </div>
    );
};

export default Login;
