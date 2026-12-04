export const PROMOS = {
  SUMMER50: {
    code: 'SUMMER50',
    type: 'percent',
    value: 15,
    maxDiscount: 750,
    minSubtotal: 999,
    label: '15% off (up to ₹750) on orders ₹999+',
  },
  FREESHIP: {
    code: 'FREESHIP',
    type: 'freeship',
    value: 0,
    minSubtotal: 0,
    label: 'Free express delivery on any order',
  },
  STEPUP10: {
    code: 'STEPUP10',
    type: 'percent',
    value: 10,
    maxDiscount: 500,
    minSubtotal: 0,
    label: '10% off (up to ₹500) on all orders',
  },
};

/**
 * Validate and calculate promo code discount and delivery fee for a given subtotal.
 */
export function evaluatePromo(rawCode, subtotal) {
  const code = String(rawCode || '').trim().toUpperCase();
  const baseDelivery = subtotal > 0 ? (subtotal >= 1999 ? 0 : 99) : 0;

  if (!code) {
    return { valid: false, code: '', promoDiscount: 0, deliveryCharge: baseDelivery, message: '' };
  }

  const promo = PROMOS[code];
  if (!promo) {
    return {
      valid: false,
      code,
      promoDiscount: 0,
      deliveryCharge: baseDelivery,
      message: 'Invalid promo code.',
    };
  }

  if (subtotal < promo.minSubtotal) {
    return {
      valid: false,
      code,
      promoDiscount: 0,
      deliveryCharge: baseDelivery,
      message: `Minimum order of ₹${promo.minSubtotal.toLocaleString('en-IN')} required for ${code}.`,
    };
  }

  if (promo.type === 'freeship') {
    return {
      valid: true,
      code,
      promoDiscount: 0,
      deliveryCharge: 0,
      message: `${code} applied: Free delivery!`,
    };
  }

  const rawDiscount = Math.round((subtotal * promo.value) / 100);
  const promoDiscount = Math.min(rawDiscount, promo.maxDiscount ?? rawDiscount);
  return {
    valid: true,
    code,
    promoDiscount,
    deliveryCharge: baseDelivery,
    message: `${code} applied: Saved ₹${promoDiscount.toLocaleString('en-IN')}!`,
  };
}
