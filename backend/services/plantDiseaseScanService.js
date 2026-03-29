const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const ML_DIR = path.join(__dirname, '..', 'ml');
const PREDICT_SCRIPT = path.join(ML_DIR, 'predict_plant_disease.py');

function titleCaseWords(str) {
    return String(str)
        .trim()
        .split(/\s+/)
        .map((w) => (w.length ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ''))
        .join(' ');
}

/** PlantVillage raw label -> human-readable (aligns with frontend diseaseDiagnosisMeta). */
function formatDiseaseName(rawLabel) {
    if (!rawLabel) return '';
    const s = String(rawLabel);
    const idx = s.indexOf('___');
    if (idx === -1) return titleCaseWords(s.replace(/_/g, ' '));
    const crop = s.slice(0, idx).replace(/_/g, ' ').trim();
    let dis = s.slice(idx + 3).replace(/_/g, ' ').trim();
    if (dis.toLowerCase().startsWith(`${crop.toLowerCase()} `)) {
        return titleCaseWords(dis);
    }
    return titleCaseWords(`${crop} ${dis}`);
}

const DETAILS = {
    'Tomato Early Blight': {
        treatment:
            'Apply Mancozeb or Chlorothalonil; remove infected lower leaves; improve airflow.',
        description:
            'Fungal leaf spots (Alternaria); often starts on older leaves with concentric rings.',
        severity: 'MEDIUM',
    },
    'Tomato Late Blight': {
        treatment:
            'Metalaxyl-M + Mancozeb or cymoxanil-based sprays; destroy infected tissue; reduce leaf wetness.',
        description: 'Destructive oomycete disease; rapid spread in cool, wet weather.',
        severity: 'HIGH',
    },
    'Tomato Bacterial Spot': {
        treatment: 'Copper sprays; avoid overhead irrigation; use clean seed.',
        description: 'Small water-soaked spots on leaves and fruit from bacteria.',
        severity: 'MEDIUM',
    },
    'Tomato Leaf Mold': {
        treatment: 'Improve ventilation; chlorothalonil or systemic fungicides per label.',
        description: 'Yellow patches on upper leaf; fuzzy mold below; common in humid greenhouses.',
        severity: 'MEDIUM',
    },
    'Tomato Septoria Leaf Spot': {
        treatment: 'Remove infected leaves; fungicide rotation (chlorothalonil, azoxystrobin).',
        description: 'Circular spots with dark borders and tiny black fruiting bodies.',
        severity: 'MEDIUM',
    },
    'Tomato Target Spot': {
        treatment: 'Fungicide programs; staking; reduce canopy humidity.',
        description: 'Target-like lesions on leaves; fungal pathogen favored by moisture.',
        severity: 'MEDIUM',
    },
    'Tomato Yellow Leaf Curl Virus': {
        treatment: 'Control whiteflies; remove infected plants; use resistant varieties.',
        description: 'Virus spread by whiteflies; severe stunting and leaf curling.',
        severity: 'HIGH',
    },
    'Tomato Mosaic Virus': {
        treatment: 'Remove infected plants; disinfect tools; use virus-free seed.',
        description: 'Mottled leaves and stunting; spread by contact and seed.',
        severity: 'MEDIUM',
    },
    'Tomato Spider Mites Two-spotted Spider Mite': {
        treatment: 'Miticides or horticultural oil; increase humidity slightly; avoid over-fertilizing.',
        description: 'Tiny mites cause stippling; fine webbing on undersides.',
        severity: 'MEDIUM',
    },
    'Tomato Healthy': {
        treatment: 'Continue good nutrition, irrigation, and scouting.',
        description: 'No disease signs detected for tomato in this image.',
        severity: 'NONE',
    },
    'Potato Early Blight': {
        treatment: 'Mancozeb/chlorothalonil; remove infected foliage; balanced fertility.',
        description: 'Dark lesions with yellow halos on older potato leaves.',
        severity: 'MEDIUM',
    },
    'Potato Late Blight': {
        treatment: 'Metalaxyl + mancozeb; haulm destruction; avoid wet foliage.',
        description: 'Greasy lesions and rapid collapse; serious in humid Terai.',
        severity: 'HIGH',
    },
    'Potato Healthy': {
        treatment: 'Maintain rotation and certified seed.',
        description: 'No disease signs detected for potato.',
        severity: 'NONE',
    },
    'Corn (maize) Common Rust': {
        treatment: 'Triazole/strobilurin fungicides if threshold exceeded; resistant hybrids.',
        description: 'Rust pustules on maize leaves; spreads in cool moist periods.',
        severity: 'MEDIUM',
    },
    'Corn (maize) Northern Leaf Blight': {
        treatment: 'Fungicides at early tasseling; crop residue management.',
        description: 'Long cigar-shaped lesions on leaves.',
        severity: 'MEDIUM',
    },
    'Corn (maize) Cercospora Leaf Spot Gray Leaf Spot': {
        treatment: 'Fungicide if severe; rotate crops; manage residue.',
        description: 'Gray rectangular leaf lesions reducing photosynthesis.',
        severity: 'MEDIUM',
    },
    'Corn (maize) Healthy': {
        treatment: 'Continue balanced NPK and pest scouting.',
        description: 'No disease signs detected for maize.',
        severity: 'NONE',
    },
};

const DEFAULT_DETAIL = {
    treatment: 'Consult your local agriculture extension office for crop-specific treatment.',
    description:
        'Model prediction from PlantVillage-trained MobileNetV2. Verify symptoms in the field.',
    severity: 'MEDIUM',
};

function normalizeDetailKey(formatted) {
    return String(formatted).trim();
}

function getDiseaseDetails(formattedName) {
    const k = normalizeDetailKey(formattedName);
    if (DETAILS[k]) return DETAILS[k];
    const lower = k.toLowerCase();
    const hit = Object.keys(DETAILS).find((d) => d.toLowerCase() === lower);
    if (hit) return DETAILS[hit];
    return { ...DEFAULT_DETAIL };
}

function resolvePythonBinary() {
    if (process.env.PYTHON_PATH && fs.existsSync(process.env.PYTHON_PATH)) {
        return process.env.PYTHON_PATH;
    }
    return process.platform === 'win32' ? 'python' : 'python3';
}

/**
 * @param {string} imagePath absolute path to temp upload
 * @param {string} [expectedCrop] optional: tomato, potato, maize, apple, ...
 * @returns {{ ok: true, raw_label: string, confidence: number, low_confidence: boolean, crop_adjusted: boolean, display_hint: string|null, global_top_label?: string } | { ok: false, error: string, message?: string, validationFailed?: boolean }}
 */
function runMobileNetPrediction(imagePath, expectedCrop) {
    if (!fs.existsSync(PREDICT_SCRIPT)) {
        return { ok: false, error: 'Prediction script not found' };
    }
    const py = resolvePythonBinary();
    const args = [PREDICT_SCRIPT, imagePath];
    if (expectedCrop && String(expectedCrop).trim()) {
        args.push(String(expectedCrop).trim().toLowerCase());
    }

    const env = { ...process.env };
    if (process.env.PLANT_DISEASE_MODEL_PATH) {
        env.PLANT_DISEASE_MODEL_PATH = process.env.PLANT_DISEASE_MODEL_PATH;
    }

    const result = spawnSync(py, args, {
        encoding: 'utf8',
        env,
        timeout: Number(process.env.PLANT_DISEASE_TIMEOUT_MS || 120000),
        maxBuffer: 12 * 1024 * 1024,
        windowsHide: true,
    });

    const stderr = (result.stderr || '').trim();
    const stdout = (result.stdout || '').trim();

    if (result.error) {
        return { ok: false, error: result.error.message || String(result.error) };
    }

    function parseLastJsonLine() {
        try {
            const line = stdout.split('\n').filter(Boolean).pop();
            if (!line) return null;
            const p = JSON.parse(line);
            return p && typeof p === 'object' ? p : null;
        } catch {
            return null;
        }
    }

    if (result.status !== 0) {
        const fail = parseLastJsonLine();
        if (fail && fail.ok === false) {
            return {
                ok: false,
                error: fail.error || 'UNKNOWN',
                message: fail.message,
                validationFailed: fail.error === 'VALIDATION_FAILED',
            };
        }
        return {
            ok: false,
            error: stderr || stdout || `Python exited with code ${result.status}`,
        };
    }

    let parsed;
    try {
        const line = stdout.split('\n').filter(Boolean).pop();
        parsed = JSON.parse(line);
    } catch {
        return { ok: false, error: `Invalid model output: ${stdout.slice(0, 200)}` };
    }

    if (!parsed.ok) {
        return {
            ok: false,
            error: parsed.error || 'Model inference failed',
            message: parsed.message,
            validationFailed: parsed.error === 'VALIDATION_FAILED',
        };
    }
    return parsed;
}

const MEDIUM_CONF_WARNING_EN =
    'Medium confidence — the result may not be exact. Verify symptoms in the field or upload a clearer photo.';
const MEDIUM_CONF_WARNING_NE =
    'मध्यम विश्वास — नतिजा पूर्ण नहुन सक्छ। खेतमै लक्षण जाँच गर्नुहोस् वा अझ स्पष्ट फोटो अपलोड गर्नुहोस्।';

const UNCERTAIN_SCAN_EN = 'Please upload a clearer full leaf image.';
const UNCERTAIN_SCAN_NE =
    'कृपया स्पष्ट, पूरा पातको फोटो अपलोड गर्नुहोस् — नतिजा निश्चित छैन।';

const STEP1_REJECT_FALLBACK_EN = 'Please upload a clear single leaf image for diagnosis.';
const STEP1_REJECT_FALLBACK_NE =
    'कृपया निदानको लागि एउटा स्पष्ट, पूरा पातको फोटो अपलोड गर्नुहोस्।';

module.exports = {
    formatDiseaseName,
    getDiseaseDetails,
    runMobileNetPrediction,
    MEDIUM_CONF_WARNING_EN,
    MEDIUM_CONF_WARNING_NE,
    UNCERTAIN_SCAN_EN,
    UNCERTAIN_SCAN_NE,
    STEP1_REJECT_FALLBACK_EN,
    STEP1_REJECT_FALLBACK_NE,
};
