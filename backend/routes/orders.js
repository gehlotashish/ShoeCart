import { Router } from 'express';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { evaluatePromo } from '../utils/promos.js';
import { hasRazorpayKeys, verifyRazorpaySignature } from '../utils/payments.js';
import { sendOrderConfirmationEmail } from '../utils/mailer.js';

const router = Router();

function makeOrderId() {
  return `SK-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

function groupItemQuantities(items) {
  const qtyByProduct = new Map();
  for (const item of items) {
    const pid = String(item.productId);
    const qty = Math.max(1, Number(item.quantity) || 1);
    qtyByProduct.set(pid, (qtyByProduct.get(pid) || 0) + qty);
  }
  return qtyByProduct;
}

router.post('/', optionalAuth, async (req, res, next) => {
  try {
    const {
      customer,
      address,
      payment = 'COD',
      items,
      promoCode = '',
      paymentDetails = {},
    } = req.body || {};

    if (!customer?.name?.trim() || !customer?.email?.trim() || !address?.trim()) {
      return res.status(400).json({ message: 'Customer details and shipping address are required.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Order must contain at least one item.' });
    }

    let paymentStatus = 'COD';
    let storedPaymentDetails = { razorpayOrderId: '', razorpayPaymentId: '', mode: 'cod' };

    if (payment === 'UPI' || payment === 'Card') {
      const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = paymentDetails;
      if (!razorpayOrderId || !razorpayPaymentId) {
        return res.status(400).json({ message: 'Payment verification details are missing.' });
      }
      if (hasRazorpayKeys()) {
        const valid = verifyRazorpaySignature({
          razorpayOrderId,
          razorpayPaymentId,
          razorpaySignature,
        });
        if (!valid) {
          return res.status(400).json({ message: 'Payment signature verification failed.' });
        }
        storedPaymentDetails = { razorpayOrderId, razorpayPaymentId, mode: 'razorpay' };
      } else {
        storedPaymentDetails = { razorpayOrderId, razorpayPaymentId, mode: 'test-sim' };
      }
      paymentStatus = 'Paid';
    }

    const qtyByProduct = groupItemQuantities(items);

    for (const [pid, needed] of qtyByProduct.entries()) {
      const prod = await Product.findOne({ id: pid });
      if (!prod) {
        return res.status(404).json({ message: `Product ${pid} not found.` });
      }
      if (prod.stock < needed) {
        return res.status(400).json({
          message: `Insufficient stock for ${prod.name}. Only ${prod.stock} left.`,
        });
      }
    }

    for (const [pid, needed] of qtyByProduct.entries()) {
      await Product.updateOne({ id: pid }, { $inc: { stock: -needed } });
    }

    const subtotal = items.reduce(
      (sum, i) => sum + Number(i.price) * Math.max(1, Number(i.quantity) || 1),
      0
    );
    const promo = evaluatePromo(promoCode, subtotal);
    const promoDiscount = promo.valid ? promo.promoDiscount : 0;
    const deliveryCharge = promo.deliveryCharge;
    const total = Math.max(0, subtotal - promoDiscount + deliveryCharge);

    const order = await Order.create({
      orderId: makeOrderId(),
      user: req.user?._id || null,
      customer: {
        name: customer.name.trim(),
        email: customer.email.trim().toLowerCase(),
        phone: String(customer.phone || '').trim(),
      },
      address: address.trim(),
      payment,
      paymentStatus,
      paymentDetails: storedPaymentDetails,
      items,
      subtotal,
      promoCode: promo.valid ? promo.code : '',
      promoDiscount,
      deliveryCharge,
      total,
      status: 'Confirmed',
    });

    if (req.user) {
      req.user.cart = [];
      await req.user.save();
    }

    const notification = await sendOrderConfirmationEmail(order.toObject());

    res.status(201).json({ order, notification });
  } catch (err) {
    next(err);
  }
});

router.get('/my', requireAuth, async (req, res, next) => {
  try {
    const orders = await Order.find({
      $or: [{ user: req.user._id }, { 'customer.email': req.user.email }],
    })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.patch('/:orderId/cancel', requireAuth, async (req, res, next) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const ownsOrder =
      (order.user && order.user.equals(req.user._id)) ||
      order.customer?.email === req.user.email;

    if (!ownsOrder && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to cancel this order.' });
    }

    if (!['Confirmed', 'Processing'].includes(order.status)) {
      return res.status(400).json({
        message: `Cannot cancel order with status "${order.status}".`,
      });
    }

    const qtyByProduct = groupItemQuantities(order.items);
    for (const [pid, qty] of qtyByProduct.entries()) {
      await Product.updateOne({ id: pid }, { $inc: { stock: qty } });
    }

    order.status = 'Cancelled';
    if (order.paymentStatus === 'Paid') {
      order.paymentStatus = 'Refunded';
    }
    await order.save();

    res.json({ order: order.toObject() });
  } catch (err) {
    next(err);
  }
});

export default router;
