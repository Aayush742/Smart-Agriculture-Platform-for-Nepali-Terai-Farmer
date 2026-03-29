const db = require('../config/db');

let productNeColumnsReady = false;

async function ensureProductNeColumns() {
    if (productNeColumnsReady) return;
    await db.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS name_ne VARCHAR(512)');
    await db.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS description_ne TEXT');
    productNeColumnsReady = true;
}

const PRODUCT_CATEGORIES = ['general', 'seeds', 'fertilizer', 'equipment', 'tools'];

/** Same as farmer shop: max rows per category when using ?perCategory=2 */
const SHOP_MAX_PER_CATEGORY = 2;

function normalizeCategory(category) {
    const c = String(category || 'general').toLowerCase().trim();
    return PRODUCT_CATEGORIES.includes(c) ? c : 'general';
}

function normalizeProductBody(body) {
    const price = parseFloat(body.price);
    const stock = parseInt(body.stock, 10);
    const emptyToNull = (v) => {
        if (v == null) return null;
        const s = String(v).trim();
        return s === '' ? null : s;
    };
    return {
        name: body.name != null ? String(body.name).trim() : '',
        description: body.description != null ? String(body.description) : '',
        name_ne: emptyToNull(body.name_ne),
        description_ne: emptyToNull(body.description_ne),
        price: Number.isFinite(price) ? price : NaN,
        stock: Number.isFinite(stock) ? stock : NaN,
        image_url: emptyToNull(body.image_url),
        category: normalizeCategory(body.category),
    };
}

function parseLang(q) {
    const v = String(q || '').toLowerCase();
    if (v === 'ne' || v.startsWith('ne-') || v === 'nepali') return 'ne';
    return 'en';
}

/** For lang=ne, swap displayed name/description when Nepali text exists. */
function localizeProductRow(row, lang) {
    if (!row || lang !== 'ne') return { ...row };
    const out = { ...row };
    const nn = out.name_ne != null && String(out.name_ne).trim();
    const dn = out.description_ne != null && String(out.description_ne).trim();
    if (nn) out.name = String(out.name_ne).trim();
    if (dn) out.description = String(out.description_ne).trim();
    delete out.name_ne;
    delete out.description_ne;
    return out;
}

function respondProducts(rows, lang) {
    if (lang === 'ne') return rows.map((r) => localizeProductRow(r, 'ne'));
    return rows;
}

// @desc    Get all products
// @route   GET /api/products
// @access  Public
const getProducts = async (req, res, next) => {
    try {
        await ensureProductNeColumns();
        const lang = parseLang(req.query.lang);

        // Farmer shop: up to 2 products per category (equipment, seeds, fertilizer, tools, general, etc.)
        const wantPerCategory = String(req.query.perCategory || '').trim();
        if (wantPerCategory === '2' || wantPerCategory === 'true') {
            const result = await db.query(`
                WITH ranked AS (
                    SELECT
                        id,
                        name,
                        description,
                        name_ne,
                        description_ne,
                        price,
                        stock,
                        image_url,
                        category,
                        created_at,
                        updated_at,
                        ROW_NUMBER() OVER (
                            PARTITION BY COALESCE(NULLIF(TRIM(LOWER(category)), ''), 'general')
                            ORDER BY id ASC
                        ) AS rn
                    FROM products
                )
                SELECT id, name, description, name_ne, description_ne, price, stock, image_url, category, created_at, updated_at
                FROM ranked
                WHERE rn <= ${SHOP_MAX_PER_CATEGORY}
                ORDER BY category ASC, name ASC
            `);
            return res.json(respondProducts(result.rows, lang));
        }

        const result = await db.query('SELECT * FROM products ORDER BY category ASC, name ASC');
        res.json(respondProducts(result.rows, lang));
    } catch (error) {
        next(error);
    }
};

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Public
const getProductById = async (req, res, next) => {
    try {
        await ensureProductNeColumns();
        const lang = parseLang(req.query.lang);
        const result = await db.query('SELECT * FROM products WHERE id = $1', [req.params.id]);
        if (result.rows.length === 0) {
            res.status(404);
            throw new Error('Product not found');
        }
        const row = result.rows[0];
        res.json(lang === 'ne' ? localizeProductRow(row, 'ne') : row);
    } catch (error) {
        next(error);
    }
};

// @desc    Create a product
// @route   POST /api/products
// @access  Private/Admin
const createProduct = async (req, res, next) => {
    try {
        await ensureProductNeColumns();
        const b = normalizeProductBody(req.body);
        if (!b.name) {
            res.status(400);
            return next(new Error('Product name is required'));
        }
        if (Number.isNaN(b.price) || Number.isNaN(b.stock)) {
            res.status(400);
            return next(new Error('Valid price and stock are required'));
        }

        const cat = normalizeCategory(b.category);
        const { rows: cntRows } = await db.query(
            `SELECT COUNT(*)::int AS c FROM products WHERE LOWER(TRIM(COALESCE(category, ''))) = $1`,
            [cat]
        );
        if (cntRows[0].c >= SHOP_MAX_PER_CATEGORY) {
            res.status(400);
            return next(
                new Error(
                    `This category already has ${SHOP_MAX_PER_CATEGORY} products (same limit as the farmer shop). Edit or delete one before adding another.`
                )
            );
        }

        const result = await db.query(
            `INSERT INTO products (name, description, name_ne, description_ne, price, stock, image_url, category)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
            [
                b.name,
                b.description || null,
                b.name_ne,
                b.description_ne,
                b.price,
                b.stock,
                b.image_url,
                b.category,
            ]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        next(error);
    }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private/Admin
const updateProduct = async (req, res, next) => {
    try {
        await ensureProductNeColumns();
        const b = normalizeProductBody(req.body);
        if (!b.name) {
            res.status(400);
            return next(new Error('Product name is required'));
        }
        if (Number.isNaN(b.price) || Number.isNaN(b.stock)) {
            res.status(400);
            return next(new Error('Valid price and stock are required'));
        }
        const result = await db.query(
            `UPDATE products SET
                name = $1, description = $2, name_ne = $3, description_ne = $4,
                price = $5, stock = $6, image_url = $7, category = $8, updated_at = CURRENT_TIMESTAMP
             WHERE id = $9 RETURNING *`,
            [
                b.name,
                b.description || null,
                b.name_ne,
                b.description_ne,
                b.price,
                b.stock,
                b.image_url,
                b.category,
                req.params.id,
            ]
        );
        if (result.rows.length === 0) {
            res.status(404);
            throw new Error('Product not found');
        }
        res.json(result.rows[0]);
    } catch (error) {
        next(error);
    }
};

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Private/Admin
const deleteProduct = async (req, res, next) => {
    try {
        const result = await db.query('DELETE FROM products WHERE id = $1 RETURNING *', [req.params.id]);
        if (result.rows.length === 0) {
            res.status(404);
            throw new Error('Product not found');
        }
        res.json({ message: 'Product removed' });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
};
