import { Router } from 'express';
import Product from '../models/Product.js';
import { optionalAuth } from '../middleware/auth.js';
import { evaluatePromo } from '../utils/promos.js';
import { createGatewayOrder } from '../utils/payments.js';

const router = Router();

router.post('/create-order', optionalAuth, async (req, res, next) => {
  try {
    const { items, promoCode = '' } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Cart items are required.' });
    }

    const qtyByProduct = new Map();
    for (const item of items) {
      const pid = String(item.productId);
      const qty = Math.max(1, Number(item.quantity) || 1);
      qtyByProduct.set(pid, (qtyByProduct.get(pid) || 0) + qty);
    }

    for (const [pid, needed] of qtyByProduct.entries()) {
      const prod = await Product.findOne({ id: pid }).lean();
      if (!prod) {
        return res.status(404).json({ message: `Product ${pid} not found.` });
      }
      if (prod.stock < needed) {
        return res.status(400).json({
          message: `Insufficient stock for ${prod.name}. Only ${prod.stock} left.`,
        });
      }
    }

    const subtotal = items.reduce(
      (sum, i) => sum + Number(i.price) * Math.max(1, Number(i.quantity) || 1),
      0
    );
    const promo = evaluatePromo(promoCode, subtotal);
    const promoDiscount = promo.valid ? promo.promoDiscount : 0;
    const total = Math.max(1, subtotal - promoDiscount + promo.deliveryCharge);

    const gateway = await createGatewayOrder(total, `rcpt_${Date.now()}`);
    res.json({ ...gateway, total });
  } catch (err) {
    next(err);
  }
});

export default router;
