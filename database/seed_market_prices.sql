-- Seed 10 Sample Products for Market Prices
-- Run this after running market_prices_enhancement.sql

INSERT INTO market_prices (commodity_name, market_name, price_per_kg, unit, quoted_at, price_type, image_url, description, quantity_available) VALUES
('Rice', 'Kathmandu Market', 45.50, 'kg', CURRENT_DATE, 'buying', 
 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400', 
 'High quality Basmati rice. Clean, well-polished grains suitable for daily consumption.', 5000),

('Wheat', 'Kathmandu Market', 35.00, 'kg', CURRENT_DATE, 'buying',
 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=400',
 'Premium wheat grains. Fresh harvest, suitable for making roti and other wheat products.', 3000),

('Corn', 'Kathmandu Market', 30.00, 'kg', CURRENT_DATE, 'buying',
 'https://images.unsplash.com/photo-1464454709131-ffd692591ee5?w=400',
 'Sweet corn kernels. Fresh and nutritious, perfect for cooking and snacks.', 2000),

('Potato', 'Kathmandu Market', 25.00, 'kg', CURRENT_DATE, 'buying',
 'https://images.unsplash.com/photo-1518977822534-7049a61ee0c2?w=400',
 'Fresh potatoes. Clean, medium-sized, suitable for all cooking purposes.', 4000),

('Tomato', 'Kathmandu Market', 60.00, 'kg', CURRENT_DATE, 'buying',
 'https://images.unsplash.com/photo-1546094097-50707d1e0a0a?w=400',
 'Ripe red tomatoes. Fresh from farm, perfect for cooking and salads.', 1500),

('Onion', 'Kathmandu Market', 40.00, 'kg', CURRENT_DATE, 'buying',
 'https://images.unsplash.com/photo-1518977822534-7049a61ee0c2?w=400',
 'Fresh onions. Medium-sized, good quality, suitable for daily cooking.', 2500),

('Lentils (Dal)', 'Kathmandu Market', 120.00, 'kg', CURRENT_DATE, 'buying',
 'https://images.unsplash.com/photo-1596797038530-2c107229654b?w=400',
 'Red lentils. Clean, well-sorted, perfect for making dal and other dishes.', 1000),

('Mustard Oil', 'Kathmandu Market', 180.00, 'liter', CURRENT_DATE, 'buying',
 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400',
 'Pure mustard oil. Cold-pressed, unrefined, traditional cooking oil.', 500),

('Ginger', 'Kathmandu Market', 200.00, 'kg', CURRENT_DATE, 'buying',
 'https://images.unsplash.com/photo-1606914469633-bd5cdfd2dc19?w=400',
 'Fresh ginger. Organic, aromatic, perfect for cooking and medicinal use.', 800),

('Turmeric', 'Kathmandu Market', 250.00, 'kg', CURRENT_DATE, 'buying',
 'https://images.unsplash.com/photo-1606914469633-bd5cdfd2dc19?w=400',
 'Pure turmeric powder. Bright yellow color, aromatic, high quality spice.', 600)

ON CONFLICT (commodity_name, quoted_at) DO UPDATE SET
    price_per_kg = EXCLUDED.price_per_kg,
    image_url = EXCLUDED.image_url,
    description = EXCLUDED.description,
    quantity_available = EXCLUDED.quantity_available;

