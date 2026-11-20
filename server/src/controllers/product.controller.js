import Product from '../models/Product.js';
import { escapeRegex } from '../utils/escapeRegex.js';

const DAY = 86400000;
const httpError = (status, message) => Object.assign(new Error(message), { status });

// Nadie puede escribir la foto desde el formulario normal; tiene su propia ruta
const stripImageFields = (body) => {
  const { imageData, imageType, imageUpdatedAt, ...rest } = body || {};
  return rest;
};

function buildFilter(query, { onlyActive = false } = {}) {
  const filter = {};
  if (onlyActive) filter.active = true;
  if (query.category) filter.category = query.category;
  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: rx }, { activeIngredient: rx }];
  }
  return filter;
}

const SORTABLE = ['name', 'category', 'price', 'stock', 'expiresAt'];

// ---------- Admin ----------
export async function listProducts(req, res) {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const filter = buildFilter(req.query);

  // Filtros rápidos: stock bajo o por vencer (solo productos activos)
  if (req.query.filter === 'low') {
    filter.active = true;
    filter.$expr = { $lte: ['$stock', '$minStock'] };
  } else if (req.query.filter === 'expiring') {
    filter.active = true;
    filter.expiresAt = { $ne: null, $lte: new Date(Date.now() + 60 * DAY) };
  }

  const sortField = SORTABLE.includes(req.query.sort) ? req.query.sort : 'name';
  const dir = req.query.dir === 'desc' ? -1 : 1;

  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort({ [sortField]: dir, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({ items, total, page, pages: Math.ceil(total / limit) });
}

export async function getProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Producto no encontrado' });
  res.json(product);
}

export async function createProduct(req, res) {
  const product = await Product.create(stripImageFields(req.body));
  res.status(201).json(product);
}

export async function updateProduct(req, res) {
  const product = await Product.findByIdAndUpdate(req.params.id, stripImageFields(req.body), {
    new: true,
    runValidators: true,
  });
  if (!product) return res.status(404).json({ message: 'Producto no encontrado' });
  res.json(product);
}

// Borrado lógico: conserva el historial de ventas
export async function deleteProduct(req, res) {
  const product = await Product.findByIdAndUpdate(req.params.id, { active: false }, { new: true });
  if (!product) return res.status(404).json({ message: 'Producto no encontrado' });
  res.json({ message: 'Producto desactivado' });
}

// Productos con stock igual o menor al mínimo
export async function lowStock(req, res) {
  const items = await Product.find({
    active: true,
    $expr: { $lte: ['$stock', '$minStock'] },
  }).sort({ stock: 1 });
  res.json(items);
}

// Productos que vencen en los próximos N días (por defecto 60)
export async function expiringSoon(req, res) {
  const days = parseInt(req.query.days) || 60;
  const limitDate = new Date(Date.now() + days * DAY);
  const items = await Product.find({
    active: true,
    expiresAt: { $ne: null, $lte: limitDate },
  }).sort({ expiresAt: 1 });
  res.json(items);
}

// ---------- Fotos ----------
const DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

// El navegador reduce la foto y la envía como data URL
export async function setImage(req, res) {
  const m = DATA_URL.exec(req.body?.dataUrl || '');
  if (!m) throw httpError(400, 'Imagen inválida. Usa JPG, PNG o WebP.');

  const buffer = Buffer.from(m[2], 'base64');
  if (buffer.length > 1.5 * 1024 * 1024) throw httpError(413, 'La imagen es muy pesada (máximo 1.5 MB).');

  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { imageData: buffer, imageType: m[1], imageUpdatedAt: new Date() },
    { new: true }
  );
  if (!product) throw httpError(404, 'Producto no encontrado');
  res.json(product);
}

export async function removeImage(req, res) {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { $unset: { imageData: 1, imageType: 1, imageUpdatedAt: 1 } },
    { new: true }
  );
  if (!product) throw httpError(404, 'Producto no encontrado');
  res.json(product);
}

export async function publicImage(req, res) {
  const p = await Product.findOne({ _id: req.params.id, active: true }).select('+imageData +imageType');
  if (!p || !p.imageData) return res.status(404).end();
  res.set('Content-Type', p.imageType || 'image/jpeg');
  res.set('Cache-Control', 'public, max-age=86400');
  res.send(p.imageData);
}

// ---------- Público (clientes) ----------
// Solo expone nombre, categoría, precio y disponibilidad (nunca la cantidad exacta)
export async function publicCatalog(req, res) {
  const filter = buildFilter(req.query, { onlyActive: true });
  const products = await Product.find(filter)
    .select('name category price stock minStock description requiresPrescription imageUpdatedAt')
    .sort({ name: 1 })
    .limit(300);

  res.json(
    products.map((p) => ({
      id: p._id,
      name: p.name,
      category: p.category,
      price: p.price,
      description: p.description || '',
      requiresPrescription: !!p.requiresPrescription,
      available: p.stock > 0,
      // 'ok' disponible, 'low' pocas unidades, 'out' agotado (nunca se publica la cantidad exacta)
      level: p.stock <= 0 ? 'out' : p.stock <= p.minStock ? 'low' : 'ok',
      image: p.imageUpdatedAt
        ? `/api/public/products/${p._id}/image?v=${p.imageUpdatedAt.getTime()}`
        : null,
    }))
  );
}
