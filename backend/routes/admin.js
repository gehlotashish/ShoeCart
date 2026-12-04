import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Router } from 'express';
import multer from 'multer';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import ContactMessage from '../models/ContactMessage.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(__dirname, '../uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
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
    const [products, orders, users, messages, revenueAgg] = await Promise.all([
      Product.countDocuments(),
      Order.countDocuments(),
      User.countDocuments(),
      ContactMessage.countDocuments(),
      Order.aggregate([{ $group: { _id: null, total: { $sum: '$total' } } }]),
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

    const product = await Product.create({
      id,
      name: body.name.trim(),
      brand: body.brand.trim(),
      category: body.category.trim(),
      price,
      oldPrice,
      discount,
      description: String(body.description || '').trim(),
      colors: Array.isArray(body.colors) && body.colors.length ? body.colors : ['Black', 'White'],
      colorImages: body.colorImages && typeof body.colorImages === 'object' ? body.colorImages : null,
      sizes: Array.isArray(body.sizes) && body.sizes.length ? body.sizes : [7, 8, 9, 10, 11],
      images: Array.isArray(body.images) && body.images.length ? body.images : ['/images/future-alpha-volt.jpg'],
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
      'colorImages',
      'images',
      'model3d',
    ];
    const updates = {};
    for (const key of allowed) {
      if (req.body?.[key] !== undefined) updates[key] = req.body[key];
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
    const orders = await Order.find().sort({ createdAt: -1 }).lean();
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
