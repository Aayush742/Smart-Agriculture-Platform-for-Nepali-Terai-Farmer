/** Canonical English disease labels → Nepali, severity, copy for AI result card */

export const diseaseNepaliNames = {
  'Potato Early Blight': 'आलुमा डढुवा',
  'Potato Late Blight': 'आलुमा ढिलो डढुवा',
  'Rice Blast': 'धानको ब्लास्ट',
  'Rice Brown Spot': 'धानमा खैरो धब्बा',
  'Rice Bacterial Blight': 'धानको ब्याक्टेरियल ब्लाइट',
  'Brown Planthopper': 'धानमा खैरो फड्के',
  'Wheat Rust': 'गहुँको रस्ट रोग',
  'Wheat Yellow Rust': 'गहुँमा पहेँलो सिन्दुरे रोग',
  'Wheat Powdery Mildew': 'गहुँको पाउडरी मिल्ड्यू',
  'Maize Leaf Blight': 'मकैमा पातको झुलसा',
  'Maize Brown Spot': 'मकैमा खैरो थोप्लो',
  'Maize Rust': 'मकैको रस्ट',
  'Tomato Early Blight': 'टमाटरमा डढुवा',
  'Tomato Late Blight': 'टमाटरमा ढिलो डढुवा',
  'Tomato Leaf Curl': 'टमाटरको पात कुर्लने',
  'Lentil Wilt': 'मसुरोको ओइलाउने रोग',
  'Mustard White Rust': 'तोरीको सेतो रस्ट',
  Healthy: 'स्वस्थ बिरुवा',
};

export const diseaseSeverity = {
  'Potato Early Blight': 'HIGH',
  'Potato Late Blight': 'HIGH',
  'Rice Blast': 'HIGH',
  'Rice Brown Spot': 'MEDIUM',
  'Rice Bacterial Blight': 'HIGH',
  'Brown Planthopper': 'HIGH',
  'Wheat Rust': 'HIGH',
  'Wheat Yellow Rust': 'HIGH',
  'Wheat Powdery Mildew': 'MEDIUM',
  'Maize Leaf Blight': 'MEDIUM',
  'Maize Brown Spot': 'MEDIUM',
  'Maize Rust': 'MEDIUM',
  'Tomato Early Blight': 'MEDIUM',
  'Tomato Late Blight': 'HIGH',
  'Tomato Leaf Curl': 'LOW',
  'Lentil Wilt': 'MEDIUM',
  'Mustard White Rust': 'LOW',
  Healthy: 'NONE',
};

export const diseaseDescriptions = {
  'Potato Early Blight': {
    en: 'A fungal disease caused by Alternaria solani. It appears as dark brown spots with yellow rings on older leaves, reducing photosynthesis and yield.',
    ne: 'अल्टर्नेरिया सोलानीले गर्दा हुने ढुसी रोग। पुराना पातमा पहेँलो घेरासहित गाढा खैरो धब्बा देखिन्छ।',
  },
  'Potato Late Blight': {
    en: 'A serious oomycete disease (Phytophthora infestans) causing greasy gray-green lesions and rapid collapse of foliage and tubers.',
    ne: 'फाइटोफ्थोरा इन्फेस्टान्सले गर्दा हुने गम्भीर रोग। पातमा चिल्लो खैरो-हरियो दाग र छिटो सुक्ने लक्षण।',
  },
  'Rice Blast': {
    en: 'A devastating fungal disease caused by Magnaporthe oryzae. Creates diamond-shaped lesions on leaves and can destroy entire crops.',
    ne: 'म्याग्नापोर्थे ओराइजेले गर्दा हुने खतरनाक ढुसी रोग। पातमा हीरा आकारका घाउ बन्छन्।',
  },
  'Rice Brown Spot': {
    en: 'Fungal leaf spots that reduce photosynthesis; common in humid Terai rice fields.',
    ne: 'ढुसीजन्य पातका धब्बाहरू; आद्र तराईको धानमा सामान्य।',
  },
  'Rice Bacterial Blight': {
    en: 'Bacterial infection causing water-soaked streaks and leaf drying; can spread quickly in warm wet weather.',
    ne: 'जीवाणु संक्रमणले पानी लागेका धर्का र पात सुकाउने; न्यानो ओसिलो मौसममा छिटो फैलिन सक्छ।',
  },
  'Brown Planthopper': {
    en: 'A serious insect pest that sucks sap from rice plants causing "hopperburn" - plants turn yellow and dry out in circular patches.',
    ne: 'धानको रस चुस्ने गम्भीर कीरा। बिरुवा गोलाकार क्षेत्रमा पहेँलो भएर सुक्छ।',
  },
  'Wheat Rust': {
    en: 'Rust fungi produce orange-brown pustules on leaves and stems, reducing grain fill.',
    ne: 'रस्ट ढुसीले पात र बोटमा सुन्तला-खैरो दाना बनाउँछ, अन्न भर्न कम गर्छ।',
  },
  'Wheat Yellow Rust': {
    en: 'A fungal disease causing yellow-orange pustules in stripes on wheat leaves. Spreads rapidly in cool and moist conditions.',
    ne: 'गहुँको पातमा पट्टीमा पहेँलो-सुन्तला रंगका दाना बन्ने ढुसी रोग। चिसो र ओसिलो मौसममा छिटो फैलिन्छ।',
  },
  'Wheat Powdery Mildew': {
    en: 'White powdery growth on leaves; favors humid canopies and can reduce yield.',
    ne: 'पातमा सेतो पाउडर जस्तो बढाइ; आद्र वातावरणमा बढ्छ।',
  },
  'Maize Leaf Blight': {
    en: 'Leaf blight lesions reduce effective leaf area and photosynthesis in maize.',
    ne: 'पातको झुलसाले मकैको प्रकाश संश्लेषण घटाउँछ।',
  },
  'Maize Brown Spot': {
    en: 'Small brown spots on leaves; often worse under moisture stress or nutrient imbalance.',
    ne: 'पातमा साना खैरो थोप्ला; आर्द्रता वा पोषण असन्तुलनमा बढी।',
  },
  'Maize Rust': {
    en: 'Rust pustules on maize foliage; can weaken plants if severe.',
    ne: 'मकैको पातमा रस्टका दाना; गम्भीर भए बिरुवा कमजोर।',
  },
  'Tomato Early Blight': {
    en: 'Alternaria leaf spots with concentric rings; starts on older leaves and spreads upward.',
    ne: 'अल्टर्नेरियाका वलययुक्त धब्बा; पुराना पातबाट माथि फैलिन्छ।',
  },
  'Tomato Late Blight': {
    en: 'Fast-spreading blight with dark lesions and fuzzy mold under humid conditions.',
    ne: 'अत्यधिक आद्रतामा गाढा घाउ र फुस्रो ढुसीसहित छिटो फैलिने डढुवा।',
  },
  'Tomato Leaf Curl': {
    en: 'Virus-like symptoms with upward leaf curling and stunted growth; often spread by whiteflies.',
    ne: 'पात माथि कुर्लने र वृद्धि रोकिए जस्ता लक्षण; प्रायः सेतो माछा कीराबाट।',
  },
  'Lentil Wilt': {
    en: 'Wilting and yellowing from soil-borne pathogens affecting lentil vascular tissue.',
    ne: 'माटोजन्य रोगले मसुरोको नसामा असर गरी ओइलाउने र पहेँलो हुने।',
  },
  'Mustard White Rust': {
    en: 'White pustules on leaves and stems of mustard family crops.',
    ne: 'तोरी वर्गका बिरुवाको पात र बोटमा सेतो दाना।',
  },
  Healthy: {
    en: 'Your plant appears healthy! No disease detected. Continue your current farming practices.',
    ne: 'तपाईंको बिरुवा स्वस्थ देखिन्छ! कुनै रोग पत्ता लागेन।',
  },
};

export const diseaseAffectedCrop = {
  'Potato Early Blight': { en: 'Potato', ne: 'आलु', icon: '🥔' },
  'Potato Late Blight': { en: 'Potato', ne: 'आलु', icon: '🥔' },
  'Rice Blast': { en: 'Rice', ne: 'धान', icon: '🌾' },
  'Rice Brown Spot': { en: 'Rice', ne: 'धान', icon: '🌾' },
  'Rice Bacterial Blight': { en: 'Rice', ne: 'धान', icon: '🌾' },
  'Brown Planthopper': { en: 'Rice', ne: 'धान', icon: '🌾' },
  'Wheat Rust': { en: 'Wheat', ne: 'गहुँ', icon: '🌿' },
  'Wheat Yellow Rust': { en: 'Wheat', ne: 'गहुँ', icon: '🌿' },
  'Wheat Powdery Mildew': { en: 'Wheat', ne: 'गहुँ', icon: '🌿' },
  'Maize Leaf Blight': { en: 'Maize', ne: 'मकै', icon: '🌽' },
  'Maize Brown Spot': { en: 'Maize', ne: 'मकै', icon: '🌽' },
  'Maize Rust': { en: 'Maize', ne: 'मकै', icon: '🌽' },
  'Tomato Early Blight': { en: 'Tomato', ne: 'टमाटर', icon: '🍅' },
  'Tomato Late Blight': { en: 'Tomato', ne: 'टमाटर', icon: '🍅' },
  'Tomato Leaf Curl': { en: 'Tomato', ne: 'टमाटर', icon: '🍅' },
  'Lentil Wilt': { en: 'Lentils', ne: 'मसुरो', icon: '🫘' },
  'Mustard White Rust': { en: 'Mustard', ne: 'तोरी', icon: '🌱' },
  Healthy: { en: '—', ne: '—', icon: '🌱' },
};

export const diseaseTreatment = {
  'Potato Early Blight': {
    immediate: {
      en: 'Remove and destroy infected leaves immediately',
      ne: 'संक्रमित पातहरू तुरुन्त हटाउनुहोस् र नष्ट गर्नुहोस्',
    },
    chemical: {
      en: 'Apply Mancozeb 75% WP @ 2g/L or Chlorothalonil fungicide',
      ne: 'म्यान्कोजेब ७५% WP @ २ग्राम/लिटर वा क्लोरोथेलोनिल ढुसीनाशक छर्नुहोस्',
    },
    prevention: {
      en: 'Avoid overhead irrigation, ensure proper plant spacing',
      ne: 'माथिबाट सिँचाइ नगर्नुहोस्, बिरुवाको उचित दूरी कायम राख्नुहोस्',
    },
  },
  'Potato Late Blight': {
    immediate: {
      en: 'Remove infected foliage and improve airflow; avoid wetting leaves.',
      ne: 'संक्रमित पात हटाउनुहोस्, हावा प्रवाह बढाउनुहोस्, पात नभिजाउनुहोस्।',
    },
    chemical: {
      en: 'Apply Metalaxyl-M + Mancozeb or recommended fungicide per local advisory',
      ne: 'मेटालाक्सिल-एम + म्यान्कोजेब वा स्थानीय सिफारिस अनुसार ढुसीनाशक',
    },
    prevention: {
      en: 'Use resistant varieties; destroy crop debris after harvest',
      ne: 'प्रतिरोधी जात प्रयोग गर्नुहोस्; कटानीपछि बाँकी नष्ट गर्नुहोस्',
    },
  },
  'Rice Blast': {
    immediate: {
      en: 'Stop excess nitrogen fertilizer application',
      ne: 'अत्यधिक नाइट्रोजन मल प्रयोग बन्द गर्नुहोस्',
    },
    chemical: {
      en: 'Apply Tricyclazole 75% WP @ 0.6g/L water',
      ne: 'ट्राइसाइक्लाजोल ७५% WP @ ०.६ग्राम/लिटर पानीमा मिसाएर छर्नुहोस्',
    },
    prevention: {
      en: 'Use resistant varieties, balanced fertilization',
      ne: 'प्रतिरोधी जात प्रयोग गर्नुहोस्, सन्तुलित मल प्रयोग गर्नुहोस्',
    },
  },
  'Rice Brown Spot': {
    immediate: {
      en: 'Improve drainage and remove heavily infected leaves',
      ne: 'जल निकास मिलाउनुहोस्, बढी संक्रमित पात हटाउनुहोस्',
    },
    chemical: {
      en: 'Apply Mancozeb or Propiconazole as per label for rice',
      ne: 'धानको लागि म्यान्कोजेब वा प्रोपिकोनाजोल लेबल अनुसार',
    },
    prevention: {
      en: 'Balanced potassium; avoid excessive nitrogen',
      ne: 'पोटास सन्तुलन; अत्यधिक नाइट्रोजन नदिनुहोस्',
    },
  },
  'Rice Bacterial Blight': {
    immediate: {
      en: 'Avoid moving through wet fields; remove worst-affected tillers',
      ne: 'भिजेको खेतमा कम हिँड्नुहोस्; बढी असर भएका कल्ला हटाउनुहोस्',
    },
    chemical: {
      en: 'Copper-based sprays or recommended bactericides per extension advice',
      ne: 'तामा आधारित छर्काइ वा प्राविधिक सल्लाह अनुसार जीवाणुनाशक',
    },
    prevention: {
      en: 'Use clean seed; avoid waterlogging',
      ne: 'सफा बीउ प्रयोग गर्नुहोस्; पानी जम्न नदिनुहोस्',
    },
  },
  'Brown Planthopper': {
    immediate: {
      en: 'Drain field water for 3-4 days to expose insects',
      ne: '३-४ दिन खेतको पानी निकाल्नुहोस् कीरा देखाउन',
    },
    chemical: {
      en: 'Apply Imidacloprid 17.8% SL @ 0.5ml/L or Buprofezin',
      ne: 'इमिडाक्लोप्रिड १७.८% SL @ ०.५ml/लिटर वा ब्युप्रोफेजिन छर्नुहोस्',
    },
    prevention: {
      en: 'Avoid excessive nitrogen, maintain field hygiene',
      ne: 'अत्यधिक नाइट्रोजन नदिनुहोस्, खेतको सरसफाइ राख्नुहोस्',
    },
  },
  'Wheat Rust': {
    immediate: {
      en: 'Scout fields early; remove volunteer wheat nearby',
      ne: 'चाँडो जाँच गर्नुहोस्; नजिकको उम्रिएको गहुँ हटाउनुहोस्',
    },
    chemical: {
      en: 'Apply Propiconazole or Tebuconazole as per local recommendation',
      ne: 'प्रोपिकोनाजोल वा टेबुकोनाजोल स्थानीय सिफारिस अनुसार',
    },
    prevention: {
      en: 'Grow resistant varieties; timely sowing',
      ne: 'प्रतिरोधी जात; समयमै बीउ छर्नुहोस्',
    },
  },
  'Wheat Yellow Rust': {
    immediate: {
      en: 'Remove infected plant parts and burn them',
      ne: 'संक्रमित बिरुवाका भागहरू हटाएर जलाउनुहोस्',
    },
    chemical: {
      en: 'Apply Propiconazole 25% EC @ 1ml/L water',
      ne: 'प्रोपिकोनाजोल २५% EC @ १ml/लिटर पानीमा मिसाएर छर्नुहोस्',
    },
    prevention: {
      en: 'Use rust-resistant varieties, early sowing',
      ne: 'रस्ट प्रतिरोधी जात प्रयोग गर्नुहोस्, समयमै बीउ छर्नुहोस्',
    },
  },
  'Wheat Powdery Mildew': {
    immediate: {
      en: 'Improve canopy airflow; avoid excess shade',
      ne: 'पातबीच हावा बढाउनुहोस्; अत्यधिक छहारी कम गर्नुहोस्',
    },
    chemical: {
      en: 'Sulfur or systemic fungicides per label',
      ne: 'सल्फर वा प्रणालीगत ढुसीनाशक लेबल अनुसार',
    },
    prevention: {
      en: 'Avoid dense planting; balanced nitrogen',
      ne: 'बाक्लो रोपाइ नगर्नुहोस्; नाइट्रोजन सन्तुलन',
    },
  },
  'Maize Leaf Blight': {
    immediate: {
      en: 'Remove lower infected leaves where practical',
      ne: 'सकिन्छ भने तल्ला संक्रमित पात हटाउनुहोस्',
    },
    chemical: {
      en: 'Apply Mancozeb or Azoxystrobin-based sprays as advised',
      ne: 'म्यान्कोजेब वा एजोक्सिस्ट्रोबिन आधारित छर्काइ सल्लाह अनुसार',
    },
    prevention: {
      en: 'Crop rotation; resistant hybrids where available',
      ne: 'बाली फेरबदल; उपलब्ध भए प्रतिरोधी संकर',
    },
  },
  'Maize Brown Spot': {
    immediate: {
      en: 'Ensure adequate potassium and drainage',
      ne: 'पोटास र जल निकास पर्याप्त मिलाउनुहोस्',
    },
    chemical: {
      en: 'Fungicide spray if severity crosses threshold (seek local advice)',
      ne: 'गम्भीर भए ढुसीनाशक (स्थानीय सल्लाह लिनुहोस्)',
    },
    prevention: {
      en: 'Balanced fertilization; debris management',
      ne: 'सन्तुलित मल; बाँकी व्यवस्थापन',
    },
  },
  'Maize Rust': {
    immediate: {
      en: 'Monitor pustule spread; act before ear formation if severe',
      ne: 'दाना फैलावट हेर्नुहोस्; गम्भीर भए कान उम्रनु अघि उपचार',
    },
    chemical: {
      en: 'Triazole/strobilurin fungicides per extension recommendation',
      ne: 'ट्रायजोल/स्ट्रोबिलुरिन ढुसीनाशक सिफारिस अनुसार',
    },
    prevention: {
      en: 'Resistant hybrids; timely planting',
      ne: 'प्रतिरोधी संकर; समयमै रोपाइ',
    },
  },
  'Tomato Early Blight': {
    immediate: {
      en: 'Prune lower leaves touching soil; mulch base',
      ne: 'माटो छुने तल्ला पात काट्नुहोस्; जरा मल्च गर्नुहोस्',
    },
    chemical: {
      en: 'Chlorothalonil or Mancozeb rotations; follow label',
      ne: 'क्लोरोथेलोनिल वा म्यान्कोजेब फेरबदल; लेबल पालना',
    },
    prevention: {
      en: 'Wider spacing; drip irrigation; stake plants',
      ne: 'फराकिलो दूरी; ड्रिप सिँचाइ; बिरुवा स्तम्भमा',
    },
  },
  'Tomato Late Blight': {
    immediate: {
      en: 'Remove infected tissue; reduce humidity in tunnels/greenhouse',
      ne: 'संक्रमित भाग हटाउनुहोस्; टनेल/ग्रीनहाउसमा आर्द्रता घटाउनुहोस्',
    },
    chemical: {
      en: 'Metalaxyl + Mancozeb or Cymoxanil combinations per advisory',
      ne: 'मेटालाक्सिल + म्यान्कोजेब वा साइमोक्सानिल मिश्रण सल्लाह अनुसार',
    },
    prevention: {
      en: 'Avoid overhead watering; use resistant varieties',
      ne: 'माथिबाट पानी नहाल्नुहोस्; प्रतिरोधी जात प्रयोग गर्नुहोस्',
    },
  },
  'Tomato Leaf Curl': {
    immediate: {
      en: 'Control whiteflies; remove severely curled plants',
      ne: 'सेतो माछा कीरा नियन्त्रण; बढी कुर्लिएका बिरुवा हटाउनुहोस्',
    },
    chemical: {
      en: 'Insecticides per IPM guidelines; avoid resistant pest buildup',
      ne: 'IPM अनुसार कीटनाशक; प्रतिरोध नबनाउनुहोस्',
    },
    prevention: {
      en: 'Yellow sticky traps; net young seedlings',
      ne: 'पहेँलो जाली जाल; विरुवा जवान अवस्थामा जाली',
    },
  },
  'Lentil Wilt': {
    immediate: {
      en: 'Uproot and destroy wilted plants; avoid moving soil between plots',
      ne: 'ओइलाएका बिरुवा उखेल्नुहोस्; प्लटबीच माटो नसार्नुहोस्',
    },
    chemical: {
      en: 'Soil treatment and seed treatment per local extension',
      ne: 'माटो र बीउ उपचार स्थानीय प्राविधिक सल्लाह अनुसार',
    },
    prevention: {
      en: 'Crop rotation; tolerant varieties; drainage',
      ne: 'बाली फेरबदल; सहनशील जात; जल निकास',
    },
  },
  'Mustard White Rust': {
    immediate: {
      en: 'Remove infected leaves early in season',
      ne: 'सिजनको सुरुमै संक्रमित पात हटाउनुहोस्',
    },
    chemical: {
      en: 'Apply recommended fungicides at first symptoms',
      ne: 'पहिलो लक्षण देखिनेबित्तिकै सिफारिस ढुसीनाशक',
    },
    prevention: {
      en: 'Avoid dense sowing; clean seed',
      ne: 'बाक्लो छर्न नदिनुहोस्; सफा बीउ',
    },
  },
  Healthy: {
    immediate: {
      en: 'No immediate action needed',
      ne: 'तत्काल कुनै कदम चाल्न आवश्यक छैन',
    },
    chemical: {
      en: 'No chemical treatment required',
      ne: 'कुनै रासायनिक उपचार आवश्यक छैन',
    },
    prevention: {
      en: 'Continue regular monitoring and good farming practices',
      ne: 'नियमित निगरानी र राम्रो कृषि अभ्यास जारी राख्नुहोस्',
    },
  },
};

export const DEFAULT_DISEASE_DESCRIPTION = {
  en: 'A plant disease affecting crop health and yield. Early treatment is recommended.',
  ne: 'बालीको स्वास्थ्य र उत्पादनमा असर गर्ने बिरुवाको रोग। चाँडो उपचार गर्न सिफारिस गरिन्छ।',
};

export const DEFAULT_DISEASE_TREATMENT = {
  immediate: {
    en: 'Isolate affected plants from healthy ones',
    ne: 'प्रभावित बिरुवाहरूलाई स्वस्थ बिरुवाबाट अलग गर्नुहोस्',
  },
  chemical: {
    en: 'Consult local agricultural office for specific treatment',
    ne: 'विशेष उपचारको लागि स्थानीय कृषि कार्यालयमा सम्पर्क गर्नुहोस्',
  },
  prevention: {
    en: 'Maintain field hygiene and proper plant nutrition',
    ne: 'खेतको सरसफाइ र उचित पोषण कायम राख्नुहोस्',
  },
};

export function canonicalDiseaseName(raw) {
  if (raw == null) return '';
  return String(raw)
    .replace(/___/g, ' ')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Resolve to a key present in diseaseNepaliNames, or null */
export function resolveDiseaseKey(rawName) {
  const c = canonicalDiseaseName(rawName);
  if (!c) return null;
  if (diseaseNepaliNames[c] !== undefined) return c;
  const lower = c.toLowerCase();
  const hit = Object.keys(diseaseNepaliNames).find((k) => k.toLowerCase() === lower);
  return hit || null;
}

export function getDiseaseMeta(englishNameRaw) {
  const raw = String(englishNameRaw || '').trim();
  const possibleMatch = raw.match(/^Possible\s+(\w+)\s+disease\s+detected\.?$/i);
  if (possibleMatch) {
    const cropWord = possibleMatch[1].toLowerCase();
    const cropNe = {
      tomato: 'टमाटर',
      potato: 'आलु',
      maize: 'मकै',
      corn: 'मकै',
      apple: 'स्याउ',
      grape: 'अंगुर',
    }[cropWord];
    return {
      key: null,
      nameEn: raw.replace(/\.$/, ''),
      nameNe:
        cropNe != null
          ? `सम्भावित ${cropNe} रोग पत्ता लाग्यो`
          : 'सम्भावित बाली रोग पत्ता लाग्यो',
      severity: 'MEDIUM',
      description: {
        en: 'The image was matched to your selected crop type. Results may be uncertain; upload a clearer close-up of affected leaves or fruit.',
        ne: 'छानिएको बाली प्रकार अनुसार नतिजा देखाइएको छ। निश्चित नहुन सक्छ; प्रभावित पात वा फलको स्पष्ट नजिकको फोटो अपलोड गर्नुहोस्।',
      },
      crop: {
        en: cropWord.charAt(0).toUpperCase() + cropWord.slice(1),
        ne: cropNe || '—',
        icon: '🌱',
      },
      treatment: DEFAULT_DISEASE_TREATMENT,
    };
  }

  const key = resolveDiseaseKey(englishNameRaw);
  const nameEn = key || canonicalDiseaseName(englishNameRaw) || String(englishNameRaw || '');
  const nameNe = key ? diseaseNepaliNames[key] : null;
  let severity = key ? diseaseSeverity[key] : 'MEDIUM';
  const lower = nameEn.toLowerCase();
  if (lower.includes('healthy') || lower.includes('no disease')) {
    severity = 'NONE';
  }
  const description = key && diseaseDescriptions[key] ? diseaseDescriptions[key] : DEFAULT_DISEASE_DESCRIPTION;
  const crop =
    key && diseaseAffectedCrop[key]
      ? diseaseAffectedCrop[key]
      : { en: '—', ne: '—', icon: '🌾' };
  const treatment =
    key && diseaseTreatment[key] ? diseaseTreatment[key] : DEFAULT_DISEASE_TREATMENT;

  return {
    key,
    nameEn,
    nameNe,
    severity,
    description,
    crop,
    treatment,
  };
}

export function severityToApiLevel(sev) {
  if (sev === 'HIGH') return 'high';
  if (sev === 'MEDIUM') return 'medium';
  if (sev === 'LOW') return 'low';
  return 'low';
}
