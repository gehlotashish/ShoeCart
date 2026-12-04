import crypto from 'crypto';
import Razorpay from 'razorpay';

/**
 * Return true when Razorpay API credentials are configured in environment.
 */
export function hasRazorpayKeys() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

/**
 * Create a Razorpay gateway order (or local test-simulation order when keys are unset).
 */
export async function createGatewayOrder(amountInRupees, receipt) {
  const amount = Math.round(Number(amountInRupees) * 100);
  if (!hasRazorpayKeys()) {
    return {
      mode: 'test-sim',
      keyId: 'rzp_test_demo',
      razorpayOrderId: `order_sim_${Date.now().toString(36)}`,
      amount,
      currency: 'INR',
    };
  }

  const client = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });

  const order = await client.orders.create({
    amount,
    currency: 'INR',
    receipt,
  });

  return {
    mode: 'razorpay',
    keyId: process.env.RAZORPAY_KEY_ID,
    razorpayOrderId: order.id,
    amount: order.amount,
    currency: order.currency,
  };
}

/**
 * Verify Razorpay payment HMAC-SHA256 signature using constant-time comparison.
 */
export function verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(String(razorpaySignature), 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}
