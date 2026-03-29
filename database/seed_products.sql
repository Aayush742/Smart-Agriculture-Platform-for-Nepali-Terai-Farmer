-- Bilingual shop catalog (EN + NE): 2 products per category (10 total).
-- Nepali display uses name_ne / description_ne when GET /api/products?lang=ne
-- WARNING: Destroys existing shop orders. Use only on dev or after backup.

ALTER TABLE products ADD COLUMN IF NOT EXISTS name_ne VARCHAR(512);
ALTER TABLE products ADD COLUMN IF NOT EXISTS description_ne TEXT;

TRUNCATE TABLE order_items, orders, products RESTART IDENTITY CASCADE;

INSERT INTO products (name, description, name_ne, description_ne, price, stock, image_url, category) VALUES
(
  'Hand Plough',
  'Heavy-duty steel hand plough for small plots.',
  'हात हलो (Hand Plough)',
  'सानो जमिनका लागि भारी-ड्युटी इस्पातको हात हलो।',
  1500.00,
  25,
  'https://images.unsplash.com/photo-1592919016327-5192807865e5?auto=format&fit=crop&q=80&w=800',
  'equipment'
),
(
  'Manual Seed Drill',
  'Precise manual seed drill for evenly sowing seeds in the field.',
  'म्यानुअल बिउ छर्ने मेसिन (Manual Seed Drill)',
  'समान रूपमा बिउ रोप्नका लागि सटीक म्यानुअल बिउ छर्ने मेसिन।',
  4500.00,
  12,
  'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&q=80&w=800',
  'equipment'
),
(
  'NPK Fertilizer',
  'Balanced NPK fertilizer (20-20-20) for all crops.',
  'एनपीके मल (NPK Fertilizer)',
  'सबै बालीका लागि सन्तुलित मल (२०:२०:२०)।',
  1200.00,
  80,
  'https://images.unsplash.com/photo-1628352081506-83c43123ed6d?auto=format&fit=crop&q=80&w=800',
  'fertilizer'
),
(
  'Urea Fertilizer 50kg',
  'High-quality urea for nitrogen supply. Supports healthy growth and high yields. Suitable for all crops. NPK: 46-0-0.',
  'युरिया मल ५० केजी (Urea Fertilizer 50kg)',
  'नाइट्रोजन आपूर्तिका लागि उच्च गुणस्तरको युरिया मल। स्वस्थ बिरुवाको वृद्धि र उच्च उत्पादनका लागि आवश्यक। सबै बालीका लागि उपयुक्त। NPK: ४६-०-०।',
  2800.00,
  50,
  'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800&h=600&fit=crop',
  'fertilizer'
),
(
  'Garden Net 10x20m',
  'Protective netting for crops. Deters birds and insects. UV resistant. Easy to install and remove.',
  'बगैंचा जालो १०x२० मिटर (Garden Net 10x20m)',
  'बाली संरक्षणका लागि सुरक्षात्मक जालो। चराहरू र किराबाट बचाउँछ। UV प्रतिरोधी। सजिलै जडान र हटाउन सकिने।',
  2200.00,
  30,
  'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800&h=600&fit=crop',
  'general'
),
(
  'Jute Bags Set (10pcs)',
  'Set of 10 heavy-duty jute bags for grain storage. Eco-friendly and breathable. Reduces moisture. Capacity 50 kg each.',
  'जुटको बोरा सेट (१० वटा) (Jute Bags Set 10pcs)',
  'अन्न भण्डारणका लागि १० वटा भारी-ड्युटी जुटका बोरा। वातावरणमैत्री र हावा पार हुने। चिसोपन रोक्छ। क्षमता: ५० केजी।',
  850.00,
  50,
  'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800&h=600&fit=crop',
  'general'
),
(
  'Hybrid Paddy Seeds',
  'High-yield variety suited to Terai soils.',
  'हाइब्रिड धानको बिउ (Hybrid Paddy Seeds)',
  'तराई क्षेत्रको माटोका लागि उपयुक्त उच्च उत्पादन दिने जात।',
  800.00,
  100,
  'https://images.unsplash.com/photo-1535905557558-afc4877bc26b?auto=format&fit=crop&q=80&w=800',
  'seeds'
),
(
  'Wheat Seeds Premium',
  'High-yield wheat for Terai. Resistant to common diseases and pests. Best for winter sowing. Yield: 3–4 tons per hectare.',
  'प्रिमियम गहुँको बिउ (Wheat Seeds Premium)',
  'तराई क्षेत्रका लागि उपयुक्त उच्च उत्पादन दिने गहुँको बिउ। सामान्य रोग र किराहरूबाट प्रतिरोधी। जाडो मौसममा रोप्न उत्तम। उत्पादन: प्रति हेक्टर ३–४ टन।',
  650.00,
  150,
  'https://images.unsplash.com/photo-1593113598332-cd288d649433?w=800&h=600&fit=crop',
  'seeds'
),
(
  'Garden Hoe Heavy Duty',
  'Strong iron hoe with wooden handle. Ideal for soil preparation and weeding. Durable build. Handle length: 120 cm.',
  'भारी-ड्युटी बगैंचा कोदालो (Garden Hoe Heavy Duty)',
  'काठको ह्यान्डल सहित बलियो फलामको कोदालो। माटो तयारी र निराईका लागि उपयुक्त। लामो समय टिक्ने निर्माण। ह्यान्डल लम्बाइ: १२० से.मी।',
  850.00,
  35,
  'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=800&h=600&fit=crop',
  'tools'
),
(
  'Pruning Shears',
  'Professional pruning shears with sharp blades. For branches and harvesting. Comfortable grip.',
  'छाँट्ने कैंची (Pruning Shears)',
  'तेज धार भएको पेशेवर-स्तरको छाँट्ने कैंची। हाँगा काट्न र फसल काट्नका लागि उपयुक्त। सहज समात्न मिल्ने ह्यान्डल।',
  1200.00,
  28,
  'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=800&h=600&fit=crop',
  'tools'
);
