import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, (req, res) => {
  res.json({ items: req.user.cart || [] });
});

router.put('/', requireAuth, async (req, res, next) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    req.user.cart = items.map((item) => ({
      key: String(item.key),
      productId: String(item.productId),
      name: String(item.name),
      brand: String(item.brand || ''),
      price: Number(item.price),
      oldPrice: Number(item.oldPrice || 0),
      image: String(item.image || ''),
      size: Number(item.size),
      color: String(item.color),
      quantity: Math.max(1, Number(item.quantity) || 1),
    }));
    await req.user.save();
    res.json({ items: req.user.cart });
  } catch (err) {
    next(err);
  }
});

export default router;
