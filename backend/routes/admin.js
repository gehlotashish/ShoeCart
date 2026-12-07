import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { Router } from 'express';
import multer from 'multer';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import ContactMessage from '../models/ContactMessage.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { SHOEKART_PRODUCT_FILTER } from '../seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localUploadDir = path.resolve(__dirname, '../uploads');

function resolveUploadDir() {
  const target = process.env.VERCEL ? path.join(os.tmpdir(), 'shoekart-uploads') : localUploadDir;
  try {
    fs.mkdirSync(target, { recursive: true });
    return target;
  } catch {
    const fallback = path.join(os.tmpdir(), 'shoekart-uploads');
    fs.mkdirSync(fallback, { recursive: true });
    return fallback;
  }
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    try {
      cb(null, resolveUploadDir());
    } catch (err) {
      cb(err);
    }
  },
  filename: (_req, file, cb) => {
    const safeExt = path.extname(file.originalname).toLowerCase();
    const base = path.basename(file.originalname, safeExt).replace(/[^a-z0-9-_]/gi, '-').slice(0, 40);
    cb(null, `${Date.now()}-${base}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (['.png', '.jpg', '.jpeg', '.webp', '.glb'].includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PNG, JPG, WEBP images or GLB 3D models are allowed.'));
    }
  },
});

const router = Router();

router.use(requireAuth, requireAdmin);

router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded.' });
  }
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
});

router.get('/stats', async (_req, res, next) => {
  try {
    const orderFilter = { orderId: { $exists: true } };
    const [products, orders, users, messages, revenueAgg] = await Promise.all([
      Product.countDocuments(SHOEKART_PRODUCT_FILTER),
      Order.countDocuments(orderFilter),
      User.countDocuments(),
      ContactMessage.countDocuments(),
      Order.aggregate([
        { $match: { ...orderFilter, status: { $ne: 'Cancelled' } } },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]),
    ]);
    res.json({
      stats: {
        products,
        orders,
        users,
        messages,
        revenue: revenueAgg[0]?.total || 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

function normalizeColors(rawColors) {
  const list = Array.isArray(rawColors)
    ? rawColors
    : typeof rawColors === 'string'
      ? rawColors.split(',')
      : [];
  return [...new Set(list.map((c) => String(c || '').trim()).filter(Boolean))];
}

function normalizeSizes(rawSizes) {
  const list = Array.isArray(rawSizes)
    ? rawSizes
    : typeof rawSizes === 'string'
      ? rawSizes.split(',')
      : [];
  return [...new Set(list.map(Number).filter((n) => Number.isFinite(n) && n > 0))].sort(
    (a, b) => a - b
  );
}

function normalizeColorImages(rawMap) {
  if (!rawMap || typeof rawMap !== 'object') return null;
  const cleaned = {};
  for (const [color, url] of Object.entries(rawMap)) {
    const k = String(color || '').trim();
    const v = String(url || '').trim();
    if (k && v) cleaned[k] = v;
  }
  return Object.keys(cleaned).length ? cleaned : null;
}

function mergeProductImages(rawImages, colorImages) {
  const base = Array.isArray(rawImages)
    ? rawImages.map((u) => String(u || '').trim()).filter(Boolean)
    : [];
  const variantUrls = colorImages ? Object.values(colorImages) : [];
  return [...new Set([...base, ...variantUrls])];
}

router.post('/products', async (req, res, next) => {
  try {
    const body = req.body || {};
    if (!body.name?.trim() || !body.brand?.trim() || !body.category?.trim()) {
      return res.status(400).json({ message: 'Name, brand, and category are required.' });
    }
    const id = body.id ? String(body.id) : String(Date.now());
    const price = Number(body.price) || 999;
    const oldPrice = Number(body.oldPrice) || price;
    const discount = oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;

    const colors = normalizeColors(body.colors);
    const sizes = normalizeSizes(body.sizes);
    const colorImages = normalizeColorImages(body.colorImages);
    const images = mergeProductImages(body.images, colorImages);

    const product = await Product.create({
      id,
      name: body.name.trim(),
      brand: body.brand.trim(),
      category: body.category.trim(),
      price,
      oldPrice,
      discount,
      description: String(body.description || '').trim(),
      colors: colors.length ? colors : ['Black', 'White'],
      colorImages,
      sizes: sizes.length ? sizes : [7, 8, 9, 10, 11],
      images: images.length ? images : ['/images/future-alpha-volt.jpg'],
      model3d: body.model3d || null,
      stock: Number(body.stock ?? 20),
      featured: Boolean(body.featured),
      newArrival: Boolean(body.newArrival),
    });
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

router.put('/products/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const allowed = [
      'name',
      'brand',
      'category',
      'price',
      'oldPrice',
      'stock',
      'featured',
      'newArrival',
      'description',
      'colors',
      'sizes',
      'colorImages',
      'images',
      'model3d',
    ];
    const updates = {};
    for (const key of allowed) {
      if (req.body?.[key] !== undefined) updates[key] = req.body[key];
    }
    if (updates.colors !== undefined) {
      const normalizedColors = normalizeColors(updates.colors);
      if (normalizedColors.length) updates.colors = normalizedColors;
      else delete updates.colors;
    }
    if (updates.sizes !== undefined) {
      const normalizedSizes = normalizeSizes(updates.sizes);
      if (normalizedSizes.length) updates.sizes = normalizedSizes;
      else delete updates.sizes;
    }
    if (updates.colorImages !== undefined) {
      updates.colorImages = normalizeColorImages(updates.colorImages);
    }
    if (updates.images !== undefined || updates.colorImages !== undefined) {
      const merged = mergeProductImages(updates.images, updates.colorImages);
      if (merged.length) updates.images = merged;
    }
    if (updates.price !== undefined || updates.oldPrice !== undefined) {
      const existing = await Product.findOne({ id });
      if (!existing) return res.status(404).json({ message: 'Product not found.' });
      const p = Number(updates.price ?? existing.price);
      const op = Number(updates.oldPrice ?? existing.oldPrice);
      updates.discount = op > p ? Math.round(((op - p) / op) * 100) : 0;
    }

    const product = await Product.findOneAndUpdate({ id }, updates, { new: true }).lean();
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    const deleted = await Product.findOneAndDelete({ id: req.params.id });
    if (!deleted) return res.status(404).json({ message: 'Product not found.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/orders', async (_req, res, next) => {
  try {
    const orders = await Order.find({ orderId: { $exists: true } }).sort({ createdAt: -1 }).lean();
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.patch('/orders/:orderId/status', async (req, res, next) => {
  try {
    const { status } = req.body || {};
    const order = await Order.findOneAndUpdate(
      { orderId: req.params.orderId },
      { status },
      { new: true, runValidators: true }
    ).lean();
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.delete('/orders/:orderId', async (req, res, next) => {
  try {
    const deleted = await Order.findOneAndDelete({ orderId: req.params.orderId });
    if (!deleted) return res.status(404).json({ message: 'Order not found.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/messages', async (_req, res, next) => {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 }).lean();
    res.json({ messages });
  } catch (err) {
    next(err);
  }
});

export default router;
