class DiseaseService {
    constructor() {
        this.rules = [
            // --- Rice (Dhan) ---
            {
                crop: 'Rice',
                symptoms: ['yellowing leaves', 'stunted growth', 'wavy edges'],
                disease: 'Rice Tungro Virus',
                treatment: 'Remove infected plants. Control green leafhoppers using recommended insecticides. Use resistant varieties for next planting.'
            },
            {
                crop: 'Rice',
                symptoms: ['brown spots on leaves', 'dead spots', 'eye-shaped spots'],
                disease: 'Brown Spot',
                treatment: 'Ensure balanced fertilization. Use fungicides like Mancozeb (2g/L). Improve field drainage and use clean seeds.'
            },
            {
                crop: 'Rice',
                symptoms: ['spindle-shaped lesions', 'gray centers', 'neck rot'],
                disease: 'Rice Blast',
                treatment: 'Avoid excessive nitrogen. Use Tricyclazole or Carbendazim. Burn straw of infected plants to prevent spread.'
            },
            // --- Wheat (Gahun) ---
            {
                crop: 'Wheat',
                symptoms: ['yellow or orange pustules', 'linear stripes on leaves'],
                disease: 'Yellow Rust',
                treatment: 'Apply fungicides like Propiconazole (Tilt) or Tebuconazole. Use resistant varieties (e.g., BL 4407). Avoid late sowing.'
            },
            {
                crop: 'Wheat',
                symptoms: ['black pustules on stems', 'broken epidermis'],
                disease: 'Stem Rust',
                treatment: 'Apply Tilt or similar fungicides. Eradicate barberry bushes (alternate host). Use resistant varieties.'
            },
            // --- Maize (Makai) ---
            {
                crop: 'Maize',
                symptoms: ['white or gray spots', 'rectangular lesions on leaves'],
                disease: 'Gray Leaf Spot',
                treatment: 'Ensure proper crop rotation. Apply foliar fungicides like Pyraclostrobin. Use resistant hybrids. Remove old crop residue.'
            },
            {
                crop: 'Maize',
                symptoms: ['ragged holes in leaves', 'frass or waste near whorl'],
                disease: 'Fall Armyworm',
                treatment: 'Regular scouting. Apply neem-based pesticides or Emamectin benzoate (0.4g/L). Use bird perches to encourage natural predators.'
            },
            // --- Potato (Alu) ---
            {
                crop: 'Potato',
                symptoms: ['water-soaked spots', 'white mold on leaf underside', 'blackening stems'],
                disease: 'Late Blight',
                treatment: 'Major threat in hills. Use Mancozeb or Metalaxyl. Ensure good hill coverage with soil. Harvest only from healthy fields.'
            },
            {
                crop: 'Potato',
                symptoms: ['concentric rings on leaves', 'leaf curling'],
                disease: 'Early Blight',
                treatment: 'Crop rotation. Balanced soil nutrients. Fungicides like Chlorothalonil or Mancozeb if symptoms appear early.'
            },
            // --- Tomato (Golbheda) ---
            {
                crop: 'Tomato',
                symptoms: ['yellowing between veins', 'wilting of whole plant'],
                disease: 'Bacterial Wilt',
                treatment: 'Use resistant varieties. Solarize soil before planting. Ensure excellent drainage. Avoid planting in fields where peppers grew previously.'
            },
            {
                crop: 'Tomato',
                symptoms: ['curled leaves', 'stunted growth', 'yellowing'],
                disease: 'Leaf Curl Virus',
                treatment: 'Control whiteflies using neem oil or yellow sticky traps. Remove and burn infected plants immediately. Use net coverage in nurseries.'
            }
        ];
    }

    /**
     * Diagnose disease based on crop and symptoms
     * @param {string} crop - Crop type
     * @param {Array<string>} selectedSymptoms - List of symptoms selected by user
     * @returns {Object|null} - { disease, treatment } or null if no match
     */
    diagnose(crop, selectedSymptoms) {
        // Basic scoring algorithm: find the rule with the most matching symptoms
        let bestMatch = null;
        let maxMatches = 0;

        const filteredRules = this.rules.filter(r => r.crop.toLowerCase() === crop.toLowerCase());

        for (const rule of filteredRules) {
            const matches = rule.symptoms.filter(s => selectedSymptoms.map(us => us.toLowerCase()).includes(s.toLowerCase())).length;

            if (matches > maxMatches && matches >= 1) { // At least one symptom must match
                maxMatches = matches;
                bestMatch = {
                    disease: rule.disease,
                    treatment: rule.treatment,
                    matchConfidence: `${Math.round((matches / rule.symptoms.length) * 100)}%`
                };
            }
        }

        return bestMatch;
    }

    /**
     * Get treatment details by disease name
     * @param {string} diseaseName - Name of the disease from AI API
     * @returns {Object|null}
     */
    diagnoseByDiseaseName(diseaseName) {
        return this.rules.find(r => r.disease.toLowerCase() === diseaseName.toLowerCase()) || null;
    }
}

module.exports = new DiseaseService();
