import { useState, useEffect } from 'react';
import { Phone, LogOut, Edit, MapPin, Camera, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import NotificationPreferences from '../components/NotificationPreferences';
import { DISTRICT_TO_CITIES, NEPAL_TERAI_DISTRICTS } from '../utils/nepalAddressData';
import LanguageToggle from '../components/LanguageToggle';

const Profile = () => {
  const { user, logout } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [citySelect, setCitySelect] = useState('');
  const [customCity, setCustomCity] = useState('');
  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    email: '',
    address: {
      village: '',
      municipality: '',
      district: '',
      province: ''
    },
    photo_url: null,
    photoPreview: null
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await api.get('/api/profile');
      const data = response.data;
      setProfileData(data);
      const nextAddress = data.profile?.location_details || {
        village: '',
        municipality: '',
        district: '',
        province: ''
      };

      const district = nextAddress?.district || '';
      const municipality = nextAddress?.municipality || '';
      const knownCities = DISTRICT_TO_CITIES[district] || [];
      if (municipality && knownCities.includes(municipality)) {
        setCitySelect(municipality);
        setCustomCity('');
      } else if (municipality) {
        setCitySelect('__custom__');
        setCustomCity(municipality);
      } else {
        setCitySelect('');
        setCustomCity('');
      }

      setFormData({
        name: data.name || '',
        phone: data.phone || '',
        email: data.email || '',
        address: nextAddress,
        photo_url: data.profile?.photo_url || null,
        photoPreview: data.profile?.photo_url || null
      });
    } catch (error) {
      console.error('Failed to fetch profile', error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert(t('profile.selectImage', language));
        return;
      }

      // Validate file size (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        alert(t('profile.imageSizeError', language));
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({
          ...formData,
          photo_url: reader.result, // Base64 string
          photoPreview: reader.result
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = () => {
    setFormData({
      ...formData,
      photo_url: null,
      photoPreview: null
    });
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const municipalityValue = citySelect === '__custom__' ? customCity.trim() : citySelect;
      const updateData = {
        name: formData.name,
        email: formData.email || null,
        address: {
          ...formData.address,
          municipality: municipalityValue
        },
        photo_url: formData.photo_url
      };

      const response = await api.put('/api/profile', updateData);

      if (response.data.success) {
        // Refresh profile from canonical GET shape + update local storage for immediate weather usage
        await fetchProfile();
        try {
          const existing = JSON.parse(localStorage.getItem('agri_user') || '{}');
          const updatedLocation = updateData.address;
          localStorage.setItem('agri_user', JSON.stringify({
            ...existing,
            name: formData.name,
            profile: {
              ...(existing.profile || {}),
              location_details: updatedLocation
            }
          }));
        } catch {
          // ignore
        }
        setEditing(false);
        alert(t('profile.profileUpdated', language));
      }
    } catch (error) {
      console.error('Failed to update profile', error);
      alert(t('profile.updateFailed', language));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="agri-page" style={{ paddingBottom: '100px', paddingTop: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ margin: 0 }}>{t('profile.title', language)}</h2>
        <LanguageToggle size="sm" variant="switch" />
      </div>

      {/* User Info Card */}
      <div className="glass-card" style={{ padding: '25px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '20px' }}>
          <div style={{ position: 'relative' }}>
            {formData.photoPreview ? (
              <div style={{ position: 'relative' }}>
                <img
                  src={formData.photoPreview}
                  alt="Profile"
                  style={{
                    width: '80px',
                    height: '80px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '3px solid var(--primary)'
                  }}
                />
                {editing && (
                  <button
                    onClick={handleRemovePhoto}
                    style={{
                      position: 'absolute',
                      top: '-5px',
                      right: '-5px',
                      background: '#dc2626',
                      color: 'white',
                      border: 'none',
                      borderRadius: '50%',
                      width: '24px',
                      height: '24px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                    }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            ) : (
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '2rem',
                fontWeight: 'bold'
              }}>
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
            )}
            {editing && (
              <label
                htmlFor="photo-upload"
                style={{
                  position: 'absolute',
                  bottom: '0',
                  right: '0',
                  background: 'var(--primary)',
                  color: 'white',
                  border: '2px solid white',
                  borderRadius: '50%',
                  width: '28px',
                  height: '28px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                }}
              >
                <Camera size={14} />
                <input
                  id="photo-upload"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  style={{ display: 'none' }}
                />
              </label>
            )}
          </div>
          <button
            onClick={() => editing ? handleSave() : setEditing(true)}
            disabled={loading}
            style={{
              background: editing ? 'var(--primary)' : 'transparent',
              color: editing ? 'white' : 'var(--primary)',
              border: '1px solid var(--primary)',
              padding: '8px 16px',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <Edit size={16} />
            {loading ? t('profile.saving', language) : editing ? t('profile.save', language) : t('profile.edit', language)}
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600' }}>
              {t('profile.fullName', language)}
            </label>
            {editing ? (
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '8px',
                  border: '1px solid var(--glass-border)',
                  fontSize: '1rem'
                }}
              />
            ) : (
              <p style={{ margin: 0, fontSize: '1.1rem', fontWeight: '600' }}>{user?.name || t('common.na', language)}</p>
            )}
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600' }}>
              {t('profile.phoneNumber', language)}
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Phone size={18} color="var(--text-muted)" />
              <p style={{ margin: 0, fontSize: '1rem' }}>{user?.phone || t('common.na', language)}</p>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600' }}>
              {t('profile.email', language)}
            </label>
            {editing ? (
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder={t('profile.emailPlaceholder', language)}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '8px',
                  border: '1px solid var(--glass-border)',
                  fontSize: '1rem'
                }}
              />
            ) : (
              <p style={{ margin: 0, fontSize: '1rem' }}>{profileData?.email || t('profile.notProvided', language)}</p>
            )}
          </div>

          {/* Address Section */}
          <div style={{ marginTop: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <MapPin size={18} color="var(--text-muted)" />
              <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                {t('profile.address', language)}
              </label>
            </div>
            {editing ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <input
                  type="text"
                  value={formData.address.village || ''}
                  onChange={(e) => setFormData({
                    ...formData,
                    address: { ...formData.address, village: e.target.value }
                  })}
                  placeholder={t('profile.villagePlaceholder', language)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid var(--glass-border)',
                    fontSize: '1rem'
                  }}
                />
                <input
                  type="text"
                  value={formData.address.municipality || ''}
                  onChange={(e) => setFormData({
                    ...formData,
                    address: { ...formData.address, municipality: e.target.value }
                  })}
                  placeholder={t('profile.municipalityPlaceholder', language)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid var(--glass-border)',
                    fontSize: '1rem'
                  }}
                />
                <select
                  value={formData.address.district || ''}
                  onChange={(e) => {
                    const nextDistrict = e.target.value;
                    const cities = DISTRICT_TO_CITIES[nextDistrict] || [];
                    setFormData({
                      ...formData,
                      address: { ...formData.address, district: nextDistrict }
                    });
                    if (cities.length > 0) {
                      setCitySelect(cities[0]);
                      setCustomCity('');
                    } else {
                      setCitySelect('__custom__');
                      setCustomCity('');
                    }
                  }}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid var(--glass-border)',
                    fontSize: '1rem',
                    background: 'white'
                  }}
                >
                  <option value="">{t('profile.districtPlaceholder', language)}</option>
                  {NEPAL_TERAI_DISTRICTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>

                <select
                  value={citySelect}
                  onChange={(e) => setCitySelect(e.target.value)}
                  disabled={!formData.address.district}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid var(--glass-border)',
                    fontSize: '1rem',
                    background: formData.address.district ? 'white' : '#f3f4f6'
                  }}
                >
                  <option value="">{t('profile.municipalityPlaceholder', language)}</option>
                  {(DISTRICT_TO_CITIES[formData.address.district] || []).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                  <option value="__custom__">{t('common.other', language)}</option>
                </select>
                {citySelect === '__custom__' ? (
                  <input
                    type="text"
                    value={customCity}
                    onChange={(e) => setCustomCity(e.target.value)}
                    placeholder={language === 'ne' ? 'आफ्नो नगर/नगरपालिका लेख्नुहोस्' : 'Type your city/municipality'}
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid var(--glass-border)',
                      fontSize: '1rem'
                    }}
                  />
                ) : null}
                <input
                  type="text"
                  value={formData.address.province || ''}
                  onChange={(e) => setFormData({
                    ...formData,
                    address: { ...formData.address, province: e.target.value }
                  })}
                  placeholder={t('profile.provincePlaceholder', language)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid var(--glass-border)',
                    fontSize: '1rem'
                  }}
                />
              </div>
            ) : (
              <div style={{ padding: '12px', background: '#f9fafb', borderRadius: '8px' }}>
                {profileData?.profile?.location_details ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {profileData.profile.location_details.village && (
                      <p style={{ margin: 0, fontSize: '0.9rem' }}>
                        <strong>{t('profile.village', language)}:</strong> {profileData.profile.location_details.village}
                      </p>
                    )}
                    {profileData.profile.location_details.municipality && (
                      <p style={{ margin: 0, fontSize: '0.9rem' }}>
                        <strong>{t('profile.municipality', language)}:</strong> {profileData.profile.location_details.municipality}
                      </p>
                    )}
                    {profileData.profile.location_details.district && (
                      <p style={{ margin: 0, fontSize: '0.9rem' }}>
                        <strong>{t('profile.district', language)}:</strong> {profileData.profile.location_details.district}
                      </p>
                    )}
                    {profileData.profile.location_details.province && (
                      <p style={{ margin: 0, fontSize: '0.9rem' }}>
                        <strong>{t('profile.province', language)}:</strong> {profileData.profile.location_details.province}
                      </p>
                    )}
                    {!profileData.profile.location_details.village &&
                      !profileData.profile.location_details.municipality &&
                      !profileData.profile.location_details.district &&
                      !profileData.profile.location_details.province && (
                        <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                          {t('profile.noAddress', language)}
                        </p>
                      )}
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    {t('profile.noAddress', language)}
                  </p>
                )}
              </div>
            )}
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600' }}>
              {t('profile.role', language)}
            </label>
            <div style={{
              display: 'inline-block',
              padding: '6px 12px',
              background: 'var(--primary-light)',
              color: 'white',
              borderRadius: '20px',
              fontSize: '0.85rem',
              fontWeight: '600',
              textTransform: 'capitalize'
            }}>
              {t(`common.roles.${user?.role || 'farmer'}`, language)}
            </div>
          </div>
        </div>
      </div>

      {/* Account Actions */}
      <div className="glass-card" style={{ padding: '20px' }}>
        <h3 style={{ marginBottom: '15px', fontSize: '1rem' }}>{t('profile.accountActions', language)}</h3>
        <button
          onClick={handleLogout}
          style={{
            width: '100%',
            padding: '12px',
            background: '#fee2e2',
            color: '#dc2626',
            border: 'none',
            borderRadius: '12px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            fontWeight: '600'
          }}
        >
          <LogOut size={20} />
          {t('profile.logout', language)}
        </button>
      </div>

      {/* Notification Settings */}
      <div style={{ marginTop: '20px' }}>
        <NotificationPreferences />
      </div>

      {/* App Info */}
      <div className="glass-card" style={{ padding: '20px', marginTop: '20px', textAlign: 'center' }}>
        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          {t('profile.appVersion', language)}
        </p>
        <p style={{ margin: '5px 0 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {t('profile.appSubtitle', language)}
        </p>
      </div>
    </div>
  );
};

export default Profile;

