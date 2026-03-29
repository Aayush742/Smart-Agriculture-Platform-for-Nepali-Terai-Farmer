import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Button from '../components/Button';
import { UserPlus } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';
import LanguageToggle from '../components/LanguageToggle';
import { DISTRICT_TO_CITIES, NEPAL_TERAI_DISTRICTS } from '../utils/nepalAddressData';

const Register = () => {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [district, setDistrict] = useState('');
    const [city, setCity] = useState('');
    const [customCity, setCustomCity] = useState('');
    const [role, setRole] = useState('farmer');
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const { register } = useAuth();
    const { language } = useLanguage();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setFieldErrors({});

        if (!district) {
            setFieldErrors({ district: 'District is required' });
            return;
        }

        const cityValue = city === '__custom__' ? customCity.trim() : city;
        if (!cityValue) {
            setFieldErrors({ city: 'City is required' });
            return;
        }

        try {
            await register({
                name,
                phone,
                email,
                password,
                address: {
                    district,
                    municipality: cityValue,
                    village: '',
                    province: ''
                },
                role
            });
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
                    <h2>{t('auth.registerTitle', language)}</h2>
                    <p style={{ color: 'var(--text-muted)' }}>{t('auth.registerSubtitle', language)}</p>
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
                            {t('auth.fullNameLabel', language)} <span style={{ color: 'red' }}>*</span>
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value);
                                clearFieldError('name');
                            }}
                            placeholder={language === 'ne' ? 'राम कुमार' : 'Ram Kumar'}
                            required
                            aria-label={t('auth.fullNameLabel', language)}
                            style={{
                                width: '100%',
                                padding: '12px 16px',
                                borderRadius: '12px',
                                border: fieldErrors.name ? '2px solid #d32f2f' : '1px solid var(--glass-border)',
                                background: 'var(--white)',
                                fontSize: '1rem',
                                outline: 'none'
                            }}
                        />
                        {fieldErrors.name && (
                            <p style={{ color: '#d32f2f', fontSize: '0.85rem', margin: '5px 0 0 0' }}>{fieldErrors.name}</p>
                        )}
                    </div>

                    <div style={{ marginBottom: '1.2rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: '500' }}>
                            {t('auth.phoneLabel', language)} <span style={{ color: 'red' }}>*</span>
                        </label>
                        <input
                            type="tel"
                            value={phone}
                            onChange={(e) => {
                                setPhone(e.target.value);
                                clearFieldError('phone');
                            }}
                            placeholder="98XXXXXXXX"
                            required
                            aria-label={t('auth.phoneLabel', language)}
                            style={{
                                width: '100%',
                                padding: '12px 16px',
                                borderRadius: '12px',
                                border: fieldErrors.phone ? '2px solid #d32f2f' : '1px solid var(--glass-border)',
                                background: 'var(--white)',
                                fontSize: '1rem',
                                outline: 'none'
                            }}
                        />
                        {fieldErrors.phone && (
                            <p style={{ color: '#d32f2f', fontSize: '0.85rem', margin: '5px 0 0 0' }}>{fieldErrors.phone}</p>
                        )}
                    </div>

                    <div style={{ marginBottom: '1.2rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: '500' }}>
                            {t('auth.emailLabel', language)} <span style={{ color: 'red' }}>*</span>
                        </label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                clearFieldError('email');
                            }}
                            placeholder="example@email.com"
                            required
                            aria-label={t('auth.emailLabel', language)}
                            style={{
                                width: '100%',
                                padding: '12px 16px',
                                borderRadius: '12px',
                                border: fieldErrors.email ? '2px solid #d32f2f' : '1px solid var(--glass-border)',
                                background: 'var(--white)',
                                fontSize: '1rem',
                                outline: 'none'
                            }}
                        />
                        {fieldErrors.email && (
                            <p style={{ color: '#d32f2f', fontSize: '0.85rem', margin: '5px 0 0 0' }}>{fieldErrors.email}</p>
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

                    <div style={{ marginBottom: '1.2rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: '500' }}>
                            {t('auth.addressLabel', language)} <span style={{ color: 'red' }}>*</span>
                        </label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '500' }}>
                                    {t('auth.districtLabel', language)}
                                </label>
                                <select
                                    value={district}
                                    onChange={(e) => {
                                        const nextDistrict = e.target.value;
                                        setDistrict(nextDistrict);
                                        const cities = DISTRICT_TO_CITIES[nextDistrict] || [];
                                        if (cities.length > 0) {
                                            setCity(cities[0]);
                                            setCustomCity('');
                                        } else {
                                            setCity('__custom__');
                                            setCustomCity('');
                                        }
                                        clearFieldError('district');
                                    }}
                                    required
                                    style={{
                                        width: '100%',
                                        padding: '12px 16px',
                                        borderRadius: '12px',
                                        border: fieldErrors.district ? '2px solid #d32f2f' : '1px solid var(--glass-border)',
                                        background: 'var(--white)',
                                        fontSize: '1rem',
                                        outline: 'none',
                                    }}
                                >
                                    <option value="" disabled>{t('common.selectDistrict', language)}</option>
                                    {NEPAL_TERAI_DISTRICTS.map((d) => (
                                        <option key={d} value={d}>{d}</option>
                                    ))}
                                </select>
                                {fieldErrors.district && (
                                    <p style={{ color: '#d32f2f', fontSize: '0.85rem', margin: '5px 0 0 0' }}>{fieldErrors.district}</p>
                                )}
                            </div>

                            <div>
                                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '500' }}>
                                    {t('auth.cityLabel', language)}
                                </label>
                                <select
                                    value={city}
                                    onChange={(e) => {
                                        setCity(e.target.value);
                                        clearFieldError('city');
                                    }}
                                    required
                                    disabled={!district}
                                    style={{
                                        width: '100%',
                                        padding: '12px 16px',
                                        borderRadius: '12px',
                                        border: fieldErrors.city ? '2px solid #d32f2f' : '1px solid var(--glass-border)',
                                        background: district ? 'var(--white)' : '#f3f4f6',
                                        fontSize: '1rem',
                                        outline: 'none',
                                    }}
                                >
                                    <option value="" disabled>{t('common.selectCityMunicipality', language)}</option>
                                    {(DISTRICT_TO_CITIES[district] || []).map((c) => (
                                        <option key={c} value={c}>{c}</option>
                                    ))}
                                    <option value="__custom__">{t('common.other', language)}</option>
                                </select>
                                {city === '__custom__' ? (
                                    <input
                                        type="text"
                                        value={customCity}
                                        onChange={(e) => {
                                            setCustomCity(e.target.value);
                                            clearFieldError('city');
                                        }}
                                        placeholder={language === 'ne' ? 'आफ्नो नगर/नगरपालिका लेख्नुहोस्' : 'Type your city/municipality'}
                                        style={{
                                            width: '100%',
                                            marginTop: '8px',
                                            padding: '12px 16px',
                                            borderRadius: '12px',
                                            border: fieldErrors.city ? '2px solid #d32f2f' : '1px solid var(--glass-border)',
                                            background: 'var(--white)',
                                            fontSize: '1rem',
                                            outline: 'none'
                                        }}
                                    />
                                ) : null}
                                {fieldErrors.city && (
                                    <p style={{ color: '#d32f2f', fontSize: '0.85rem', margin: '5px 0 0 0' }}>{fieldErrors.city}</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div style={{ marginBottom: '1.2rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>{t('auth.roleLabel', language)}</label>
                        <select
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '12px 16px',
                                borderRadius: '12px',
                                border: '1px solid var(--glass-border)',
                                background: 'var(--white)',
                                fontSize: '1rem',
                                outline: 'none',
                            }}
                        >
                            <option value="farmer">{t('common.roles.farmer', language)}</option>
                            <option value="extension_officer">{t('common.roles.extension_officer', language)}</option>
                            <option value="admin">{t('common.roles.admin', language)}</option>
                        </select>
                    </div>

                    <Button type="submit" variant="primary">
                        <UserPlus size={20} /> {t('auth.registerBtn', language)}
                    </Button>
                </form>

                <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.9rem' }}>
                    {t('auth.alreadyHaveAccount', language)} <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 'bold' }}>{t('common.login', language)}</Link>
                </p>
            </div>
        </div>
    );
};

export default Register;
