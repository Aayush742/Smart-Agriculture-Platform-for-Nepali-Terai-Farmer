import { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Search,
  CheckCircle,
  XCircle,
  Camera,
  Upload,
  Info,
  Loader2,
} from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';
import useOnlineStatus from '../hooks/useOnlineStatus';
import useSyncQueue from '../hooks/useSyncQueue';
import { useAuth } from '../hooks/useAuth';
import { getDiseaseMeta, severityToApiLevel } from '../utils/diseaseDiagnosisMeta';

const getSeverityBadgeLabel = (severity, language) => {
  const labels = {
    HIGH: { en: 'HIGH', ne: 'उच्च' },
    MEDIUM: { en: 'MEDIUM', ne: 'मध्यम' },
    LOW: { en: 'LOW', ne: 'कम' },
    NONE: { en: 'HEALTHY', ne: 'स्वस्थ' },
  };
  return labels[severity]?.[language] || labels.NONE[language];
};

const SEVERITY_BADGE_BG = {
  HIGH: '#DC2626',
  MEDIUM: '#F59E0B',
  LOW: '#16A34A',
  NONE: '#6B7280',
};

function mergeAiScanMeta(scanResult) {
  const base =
    scanResult?.success && scanResult.data?.disease ? getDiseaseMeta(scanResult.data.disease) : null;
  if (!base) return null;

  const sev = String(scanResult.data.severity || '').toUpperCase();
  const sevOk = ['HIGH', 'MEDIUM', 'LOW', 'NONE'].includes(sev) ? sev : base.severity;

  // Prioritize AI-generated specific remedies if present
  const treatment = { ...base.treatment };
  if (scanResult.data.treatment) {
    treatment.immediate = {
      en: scanResult.data.treatment,
      ne: scanResult.data.treatment // Fallback to EN if NE is not explicitly returned by Gemini yet
    };
  }
  if (scanResult.data.prevention) {
    treatment.prevention = {
      en: scanResult.data.prevention,
      ne: scanResult.data.prevention
    };
  }

  return {
    ...base,
    severity: sevOk,
    description: {
      en: scanResult.data.explanation || scanResult.data.description || base.description.en,
      ne: base.description.ne,
    },
    treatment,
  };
}

function parseConfidencePercent(raw) {
  if (raw == null || raw === '') return null;
  const n = typeof raw === 'number' ? raw : parseFloat(String(raw), 10);
  if (!Number.isFinite(n)) return null;
  return n <= 1 ? Math.round(n * 10000) / 100 : Math.round(n * 100) / 100;
}

const Disease = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const isOnline = useOnlineStatus();
  const { addToQueue } = useSyncQueue();
  const [scanMode, setScanMode] = useState('manual'); // 'manual' or 'ai'
  const [crop, setCrop] = useState('');
  const [symptoms, setSymptoms] = useState([]);
  const [selectedSymptom, setSelectedSymptom] = useState('');
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lastAction, setLastAction] = useState(null); // { mode: 'ai'|'manual', payload?: any }
  const [escalateModalOpen, setEscalateModalOpen] = useState(false);
  const [toast, setToast] = useState(null); // { type: 'ok' | 'err', text: string }

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(id);
  }, [toast]);

  // ... (keep commonSymptoms and commonCrops as is)
  const commonSymptoms = [
    'Yellowing leaves',
    'Brown spots on leaves',
    'Wilting',
    'Stunted growth',
    'Leaf curling',
    'White powdery coating',
    'Dark lesions',
    'Root rot',
    'Fruit drop',
    'Leaf blight',
    'Dead spots',
    'Yellow or orange pustules',
    'Linear stripes on leaves',
    'White or gray spots',
    'Rectangular lesions on leaves'
  ];

  const commonCrops = [
    'Rice',
    'Wheat',
    'Maize',
    'Potato',
    'Tomato',
    'Cucumber',
    'Chili',
    'Onion',
    'Garlic',
    'Mustard'
  ];

  const addSymptom = () => {
    if (selectedSymptom && !symptoms.includes(selectedSymptom)) {
      setSymptoms([...symptoms, selectedSymptom]);
      setSelectedSymptom('');
    }
  };

  const removeSymptom = (symptom) => {
    setSymptoms(symptoms.filter(s => s !== symptom));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDiagnosis = async () => {
    if (scanMode === 'manual' && (!crop || symptoms.length === 0)) {
      alert(t('disease.formError', language));
      return;
    }

    if (scanMode === 'ai' && !image) {
      alert(t('disease.photoError', language));
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      let response;
      if (scanMode === 'ai') {
        const formData = new FormData();
        formData.append('image', image);
        const unsupportedModelCrops = new Set(['rice', 'wheat', 'mustard', 'onion', 'garlic', 'cucumber']);
        const k = (crop || '').trim().toLowerCase();
        if (k && !unsupportedModelCrops.has(k)) {
          if (k === 'chili') formData.append('expected_crop', 'chili');
          else if (k === 'corn') formData.append('expected_crop', 'maize');
          else formData.append('expected_crop', k);
        }
        setLastAction({ mode: 'ai' });
        response = await api.post('/api/disease/scan', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        setLastAction({ mode: 'manual', payload: { crop, symptoms } });
        response = await api.post('/api/disease/advisory', {
          crop,
          symptoms
        });
      }

      setResult(response.data);
    } catch (error) {
      const status = error?.response?.status;
      const data = error?.response?.data;
      const serverMsg = data?.message || data?.error;
      if (status === 503) {
        setResult({
          success: false,
          error:
            typeof serverMsg === 'string' && serverMsg !== 'SERVICE_UNAVAILABLE'
              ? serverMsg
              : t('disease.serviceUnavailable', language),
          status: 503
        });
      } else {
        setResult({
          success: false,
          error:
            (typeof serverMsg === 'string' ? serverMsg : null) ||
            error.message ||
            'Diagnosis failed. Please try again.',
          status: status || 500
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const retry = () => {
    if (loading) return;
    if (lastAction?.mode === 'ai') return handleDiagnosis();
    return handleDiagnosis();
  };

  const handleEscalate = async () => {
    if (!result?.success) return;
    const payload = {
      crop,
      symptoms,
      diagnosis: result.data,
      severity: 'medium'
    };

    try {
      if (!isOnline) {
        await addToQueue({ url: '/api/disease/escalate', method: 'POST', body: payload });
        alert(language === 'ne' ? 'अफलाइन: केस क्युउमा राखियो। अनलाइन हुँदा पठाइनेछ।' : 'Offline: case queued and will be sent when online.');
        return;
      }

      await api.post('/api/disease/escalate', payload);
      alert(language === 'ne' ? 'विशेषज्ञलाई पठाइयो।' : 'Forwarded to Extension Officer.');
    } catch (e) {
      alert(language === 'ne' ? 'पठाउन असफल भयो।' : 'Failed to forward case.');
    }
  };

  const openAiEscalateModal = () => {
    if (!result?.success || !result.data?.disease) return;
    const meta = mergeAiScanMeta(result);
    if (!meta || (meta.severity !== 'HIGH' && meta.severity !== 'MEDIUM')) return;
    if (user?.role !== 'farmer') return;
    setEscalateModalOpen(true);
  };

  const submitAiEscalate = async () => {
    if (!result?.success || !result.data?.disease) return;
    setEscalateModalOpen(false);
    const meta = mergeAiScanMeta(result) || getDiseaseMeta(result.data.disease);
    const conf = parseConfidencePercent(result.data.confidence ?? result.data.matchConfidence);
    const diagnosis = {
      ...result.data,
      disease_name: meta.nameEn,
      disease_name_nepali: meta.nameNe || meta.nameEn,
      confidence: conf,
      severityLevel: meta.severity,
      image_url: result.data.image_url || imagePreview || null, // Use server-side URL if available
      source: 'ai_scan',
    };
    const payload = {
      symptoms: ['AI Photo Diagnosis'],
      diagnosis,
      severity: severityToApiLevel(meta.severity),
      image_url: result.data.image_url || null // Pass to top level for disease_cases table
    };
    try {
      if (!isOnline) {
        await addToQueue({ url: '/api/disease/escalate', method: 'POST', body: payload });
        setToast({
          type: 'ok',
          text:
            language === 'ne'
              ? 'अफलाइन: केस क्युउमा राखियो। अनलाइन हुँदा पठाइनेछ।'
              : 'Offline: case queued and will be sent when online.',
        });
        return;
      }
      await api.post('/api/disease/escalate', payload);
      setToast({
        type: 'ok',
        text: t('disease.escalateSuccess', language),
      });
    } catch (e) {
      console.error(e);
      setToast({ type: 'err', text: t('disease.escalateError', language) });
    }
  };

  const aiMeta = mergeAiScanMeta(result);
  const aiConfidence = result?.success && result.data?.disease
    ? parseConfidencePercent(result.data.confidence ?? result.data.matchConfidence)
    : null;
  const aiUncertain = result?.success && result.data?.predictionStatus === 'uncertain';

  return (
    <div className="agri-page" style={{ paddingBottom: '100px', paddingTop: '20px' }}>
      <h2 style={{ marginBottom: '20px' }}>{t('disease.title', language)}</h2>

      {/* Mode Toggle */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <button
          onClick={() => setScanMode('manual')}
          className={scanMode === 'manual' ? 'btn-primary' : 'btn-outline'}
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
        >
          <Search size={20} /> {t('disease.manualMode', language)}
        </button>
        <button
          onClick={() => setScanMode('ai')}
          className={scanMode === 'ai' ? 'btn-primary' : 'btn-outline'}
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
        >
          <Camera size={20} /> {t('disease.aiMode', language)}
        </button>
      </div>

      {scanMode === 'manual' ? (
        <>
          {/* Crop Selection */}
          <div className="glass-card" style={{ padding: '20px', marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600' }}>
              {t('disease.cropLabel', language)}
            </label>
            <select
              value={crop}
              onChange={(e) => setCrop(e.target.value)}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '12px',
                border: '1px solid var(--glass-border)',
                fontSize: '1rem',
                background: 'white'
              }}
            >
              <option value="">{t('disease.selectCrop', language)}</option>
              {commonCrops.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Symptoms Selection */}
          <div className="glass-card" style={{ padding: '20px', marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600' }}>
              {t('disease.symptomsLabel', language)}
            </label>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
              <select
                value={selectedSymptom}
                onChange={(e) => setSelectedSymptom(e.target.value)}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: '12px',
                  border: '1px solid var(--glass-border)',
                  fontSize: '1rem',
                  background: 'white'
                }}
              >
                <option value="">{t('disease.selectSymptom', language)}</option>
                {commonSymptoms.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <button
                onClick={addSymptom}
                className="btn-primary"
                style={{ width: 'auto', padding: '12px 20px' }}
              >
                {t('disease.add', language)}
              </button>
            </div>

            {/* Selected Symptoms */}
            {symptoms.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {symptoms.map((symptom) => (
                  <div
                    key={symptom}
                    style={{
                      background: 'var(--primary-light)',
                      color: 'white',
                      padding: '8px 12px',
                      borderRadius: '20px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '0.85rem'
                    }}
                  >
                    <span>{symptom}</span>
                    <button
                      onClick={() => removeSymptom(symptom)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'white',
                        cursor: 'pointer',
                        padding: 0,
                        display: 'flex',
                        alignItems: 'center'
                      }}
                    >
                      <XCircle size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        /* AI Scan UI */
        <div className="glass-card" style={{ padding: '20px', marginBottom: '20px', textAlign: 'center' }}>
          <label style={{ display: 'block', marginBottom: '15px', fontWeight: '600', textAlign: 'left' }}>
            {t('disease.uploadTitle', language)}
          </label>

          {!imagePreview ? (
            <div
              onClick={() => document.getElementById('imageInput').click()}
              style={{
                border: '2px dashed var(--glass-border)',
                borderRadius: '12px',
                padding: '40px 20px',
                cursor: 'pointer',
                background: 'rgba(255,255,255,0.5)',
                transition: 'all 0.3s ease'
              }}
              onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--primary)'}
              onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--glass-border)'}
            >
              <Upload size={48} color="var(--primary)" style={{ marginBottom: '10px' }} />
              <p style={{ margin: 0, fontWeight: '500' }}>{t('disease.uploadPlaceholder', language)}</p>
              <p style={{ margin: '5px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {t('disease.fileTypes', language)}
              </p>
            </div>
          ) : (
            <div style={{ position: 'relative', display: 'inline-block', width: '100%' }}>
              <img
                src={imagePreview}
                alt="Plant preview"
                style={{ width: '100%', maxHeight: '300px', objectFit: 'cover', borderRadius: '12px' }}
              />
              <button
                onClick={() => { setImage(null); setImagePreview(null); }}
                style={{
                  position: 'absolute',
                  top: '10px',
                  right: '10px',
                  background: 'rgba(255,255,255,0.8)',
                  border: 'none',
                  borderRadius: '50%',
                  padding: '5px',
                  cursor: 'pointer'
                }}
              >
                <XCircle size={24} color="#dc2626" />
              </button>
            </div>
          )}

          <input
            id="imageInput"
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            style={{ display: 'none' }}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '15px', padding: '10px', background: 'var(--primary-light)', borderRadius: '8px', color: 'white', fontSize: '0.85rem' }}>
            <Info size={16} />
            <p style={{ margin: 0, textAlign: 'left' }}>
              {t('disease.photoInstruction', language)}
            </p>
          </div>
        </div>
      )}

      {/* Diagnose Button */}
      <button
        onClick={handleDiagnosis}
        className="btn-primary"
        disabled={loading || (scanMode === 'manual' ? (!crop || symptoms.length === 0) : !image)}
        style={{
          marginBottom: '20px',
          opacity: (loading || (scanMode === 'manual' ? (!crop || symptoms.length === 0) : !image)) ? 0.5 : 1
        }}
      >
        {loading
          ? (scanMode === 'ai' ? t('disease.scanningImage', language) : t('disease.processing', language))
          : (scanMode === 'ai' ? t('disease.diagnoseAIBtn', language) : t('disease.diagnoseBtn', language))}
      </button>

      {loading && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            marginBottom: '20px',
            color: 'var(--text-muted)',
          }}
        >
          <Loader2 size={28} color="var(--primary)" className="disease-loading-icon" aria-hidden />
          <span>{scanMode === 'ai' ? t('disease.scanningImage', language) : t('disease.processing', language)}</span>
        </div>
      )}

      {/* Results */}
      {result && !loading && (
        <div className="glass-card" style={{
          padding: '20px',
          background: !result.success ? '#fee2e2' : aiUncertain ? '#fffbeb' : '#f0fdf4',
          borderLeft: `5px solid ${!result.success ? '#dc2626' : aiUncertain ? '#f59e0b' : 'var(--primary)'}`
        }}>
          {aiUncertain ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
                <AlertTriangle size={24} color="#d97706" />
                <h3 style={{ margin: 0 }}>{t('disease.uncertainTitle', language)}</h3>
              </div>
              <p style={{ margin: '0 0 14px 0', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                {language === 'ne'
                  ? (result.data.messageNe || result.data.message || t('disease.diagnosisFailed', language))
                  : (result.data.message || result.data.messageNe || t('disease.diagnosisFailed', language))}
              </p>
              {result.data.croppedPreviewBase64 ? (
                <div style={{ marginBottom: '16px' }}>
                  <p style={{ margin: '0 0 8px 0', fontWeight: 600, fontSize: '13px' }}>
                    {t('disease.croppedLeafPreview', language)}
                  </p>
                  <img
                    src={`data:image/jpeg;base64,${result.data.croppedPreviewBase64}`}
                    alt=""
                    style={{ maxWidth: '100%', maxHeight: '220px', borderRadius: '10px', objectFit: 'contain', border: '1px solid #fde68a' }}
                  />
                </div>
              ) : null}
              {result.data.confidence != null && (
                <p style={{ margin: '0 0 14px 0', fontSize: '0.85rem', color: '#92400e' }}>
                  {t('disease.confidence', language)}: {parseConfidencePercent(result.data.confidence)}%
                </p>
              )}
              <button type="button" onClick={retry} className="btn-primary" disabled={loading}>
                {t('common.retry', language)}
              </button>
            </>
          ) : result.success && result.data?.disease && aiMeta ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
                <CheckCircle size={24} color="var(--primary)" />
                <h3 style={{ margin: 0 }}>{t('disease.diagnosisFound', language)}</h3>
              </div>

              {result.isMock && (
                <div style={{ padding: '8px 12px', background: '#3b82f6', color: 'white', borderRadius: '8px', marginBottom: '15px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Info size={16} />
                  <span>{result.message}</span>
                </div>
              )}

              {(result.data.mediumConfidence || result.data.lowConfidence) && (
                <div
                  style={{
                    marginBottom: '14px',
                    padding: '10px 12px',
                    background: '#FEF3C7',
                    borderLeft: '4px solid #F59E0B',
                    borderRadius: '8px',
                    fontSize: '13px',
                  }}
                >
                  <div style={{ fontWeight: 800, marginBottom: '6px', color: '#92400E' }}>
                    ⚠️ {t('disease.mediumConfidenceBadge', language)}
                  </div>
                  <div style={{ color: '#78350F', lineHeight: 1.45 }}>
                    {language === 'ne'
                      ? (result.data.warning_ne || result.data.warning)
                      : (result.data.warning || result.data.warning_ne)}
                  </div>
                </div>
              )}

              {result.data.croppedPreviewBase64 ? (
                <div style={{ marginBottom: '14px' }}>
                  <p style={{ margin: '0 0 8px 0', fontWeight: 600, fontSize: '12px', color: '#6b7280' }}>
                    {t('disease.croppedLeafPreview', language)}
                  </p>
                  <img
                    src={`data:image/jpeg;base64,${result.data.croppedPreviewBase64}`}
                    alt=""
                    style={{ maxWidth: '100%', maxHeight: '160px', borderRadius: '8px', objectFit: 'contain', border: '1px solid #e5e7eb' }}
                  />
                </div>
              ) : null}

              <div style={{ marginBottom: '12px' }}>
                <p style={{ margin: '0 0 4px 0', fontWeight: 600, fontSize: '15px' }}>
                  {t('disease.diseaseName', language)}: {language === 'ne' ? (aiMeta.nameNe || aiMeta.nameEn) : aiMeta.nameEn}
                </p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: '12px',
                    fontWeight: 700,
                    padding: '4px 12px',
                    borderRadius: '999px',
                    background: SEVERITY_BADGE_BG[aiMeta.severity] || SEVERITY_BADGE_BG.MEDIUM,
                    color: '#fff',
                  }}
                >
                  {getSeverityBadgeLabel(aiMeta.severity, language)}
                </span>
                {aiConfidence != null && (
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    {t('disease.confidence', language)}: {aiConfidence}%
                  </span>
                )}
              </div>

              <div style={{ marginBottom: '14px', fontSize: '13px', color: '#6b7280' }}>
                <span style={{ marginRight: '6px' }}>{aiMeta.crop.icon}</span>
                <span>{t('disease.affectedCropLabel', language)}: </span>
                <strong style={{ color: 'var(--text-dark)' }}>
                  {language === 'ne' ? aiMeta.crop.ne : aiMeta.crop.en}
                </strong>
              </div>

              {result.data.predictedCrop ? (
                <p style={{ margin: '0 0 14px 0', fontSize: '12px', color: '#6b7280' }}>
                  <span style={{ fontWeight: 600 }}>{t('disease.modelPredictedCrop', language)}: </span>
                  {result.data.predictedCrop}
                </p>
              ) : null}

              <div
                style={{
                  background: '#F9FAFB',
                  borderRadius: '8px',
                  padding: '12px',
                  marginBottom: '16px',
                }}
              >
                <p style={{ margin: '0 0 6px 0', fontWeight: 600, fontSize: '13px' }}>
                  ℹ️ {t('disease.descriptionLabel', language)}
                </p>
                <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5 }}>
                  {language === 'ne' ? (aiMeta.description.ne || aiMeta.description.en) : aiMeta.description.en}
                </p>
              </div>

              <p style={{ margin: '0 0 10px 0', fontWeight: 700, fontSize: '14px' }}>
                💊 {t('disease.treatmentStepsLabel', language)}
              </p>

              {[
                { key: 'immediate', border: '#DC2626', title: t('disease.stepImmediateTitle', language), emoji: '🚨', step: 1 },
                { key: 'chemical', border: '#2563EB', title: t('disease.stepChemicalTitle', language), emoji: '🧪', step: 2 },
                { key: 'prevention', border: '#16A34A', title: t('disease.stepPreventionTitle', language), emoji: '🛡️', step: 3 },
              ].map(({ key, border, title, emoji, step }) => {
                const pair = aiMeta.treatment[key];
                return (
                  <div
                    key={key}
                    style={{
                      background: '#fff',
                      borderLeft: `4px solid ${border}`,
                      borderRadius: '8px',
                      padding: '12px',
                      marginBottom: '8px',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 800,
                          background: '#f1f5f9',
                          borderRadius: '6px',
                          padding: '2px 8px',
                        }}
                      >
                        {step}
                      </span>
                      <span style={{ fontWeight: 700, fontSize: '13px' }}>
                        {emoji} {title}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5 }}>
                      {language === 'ne' ? (pair.ne || pair.en) : pair.en}
                    </p>
                  </div>
                );
              })}

              {user?.role === 'farmer' &&
                (aiMeta.severity === 'HIGH' || aiMeta.severity === 'MEDIUM') && (
                  <button
                    type="button"
                    onClick={openAiEscalateModal}
                    style={{
                      width: '100%',
                      marginTop: '12px',
                      height: '48px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#2D6A4F',
                      color: '#fff',
                      fontWeight: 700,
                      fontSize: '15px',
                      cursor: 'pointer',
                    }}
                  >
                    {t('disease.forwardExpertBtn', language)}
                  </button>
                )}
            </>
          ) : result.success ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
                <CheckCircle size={24} color="var(--primary)" />
                <h3 style={{ margin: 0 }}>{t('disease.diagnosisFound', language)}</h3>
              </div>

              {result.isMock && (
                <div style={{ padding: '8px 12px', background: '#3b82f6', color: 'white', borderRadius: '8px', marginBottom: '15px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Info size={16} />
                  <span>{result.message}</span>
                </div>
              )}

              <div style={{ marginBottom: '15px' }}>
                <p style={{ margin: '5px 0', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  {language === 'ne' ? 'बिरुवाको नाम' : 'Plant Name'}: {result.data.plant}
                </p>
                {result.data.confidence && (
                  <p style={{ margin: '5px 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    {t('disease.confidence', language)}: {result.data.confidence}%
                  </p>
                )}
              </div>

              <div>
                <div style={{ marginBottom: '15px' }}>
                  <p style={{ margin: '5px 0', fontWeight: '600' }}>{t('disease.treatment', language)}:</p>
                  <p style={{ margin: '5px 0', color: 'var(--text-muted)', lineHeight: '1.6' }}>{result.data.treatment}</p>
                </div>

                {result.data.preventive_measures && result.data.preventive_measures.length > 0 && (
                  <div>
                    <p style={{ margin: '15px 0 5px', fontWeight: '600' }}>{t('disease.preventiveMeasures', language)}:</p>
                    <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                      {result.data.preventive_measures.map((measure, idx) => (
                        <li key={idx} style={{ marginBottom: '4px' }}>{measure}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div style={{ marginTop: '16px' }}>
                <button
                  type="button"
                  onClick={handleEscalate}
                  className="btn-primary"
                  aria-label={t('disease.forwardExpertBtn', language)}
                >
                  {t('disease.forwardExpertBtn', language)}
                </button>
              </div>
            </>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
                <AlertTriangle size={24} color="#dc2626" />
                <h3 style={{ margin: 0 }}>
                  {result.code === 'INVALID_IMAGE'
                    ? t('disease.invalidLeafImageTitle', language)
                    : result.code === 'NO_MATCH'
                      ? t('disease.noMatch', language)
                      : t('common.error', language)}
                </h3>
              </div>
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                {result.code === 'INVALID_IMAGE'
                  ? (language === 'ne' && result.messageNe
                    ? result.messageNe
                    : (result.message || t('disease.invalidLeafImage', language)))
                  : result.code === 'NO_MATCH'
                    ? (result.message || t('disease.consultExpert', language))
                    : (result.error || result.message || t('disease.diagnosisFailed', language))}
              </p>
              <div style={{ marginTop: '14px' }}>
                <button
                  type="button"
                  onClick={retry}
                  className="btn-primary"
                  style={{ opacity: loading ? 0.6 : 1 }}
                  disabled={loading}
                >
                  {t('common.retry', language)}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {escalateModalOpen && (
        <div
          role="presentation"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.45)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={() => setEscalateModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="escalate-dialog-title"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#fff',
              borderRadius: '12px',
              maxWidth: '400px',
              width: '100%',
              padding: '20px',
              boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
            }}
          >
            <h3 id="escalate-dialog-title" style={{ margin: '0 0 10px 0', fontSize: '1.1rem' }}>
              {t('disease.escalateConfirmTitle', language)}
            </h3>
            <p style={{ margin: '0 0 20px 0', fontSize: '14px', color: '#4b5563', lineHeight: 1.5 }}>
              {t('disease.escalateConfirmMsg', language)}
            </p>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={submitAiEscalate}
                style={{
                  flex: 1,
                  minWidth: '120px',
                  height: '44px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#2e7d32',
                  color: '#fff',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {t('disease.escalateConfirmYes', language)}
              </button>
              <button
                type="button"
                onClick={() => setEscalateModalOpen(false)}
                style={{
                  flex: 1,
                  minWidth: '120px',
                  height: '44px',
                  borderRadius: '8px',
                  border: '1px solid #d1d5db',
                  background: '#f3f4f6',
                  color: '#374151',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {t('disease.escalateConfirmCancel', language)}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: '24px',
            left: '16px',
            right: '16px',
            zIndex: 10001,
            padding: '14px 16px',
            borderRadius: '10px',
            background: toast.type === 'ok' ? '#14532d' : '#7f1d1d',
            color: '#fff',
            fontSize: '14px',
            lineHeight: 1.45,
            boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
            whiteSpace: 'pre-line',
          }}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
};

export default Disease;

