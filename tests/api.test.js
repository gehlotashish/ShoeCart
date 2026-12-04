import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const PORT = 5055;
const BASE = `http://localhost:${PORT}`;
let serverProc;
let createdOrderId = null;
let adminToken = null;

async function waitForHealth() {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {
      // Wait for server startup
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Test API server failed to start');
}

describe('ShoeKart API integration', () => {
  before(async () => {
    serverProc = spawn(process.execPath, ['backend/index.js'], {
      env: { ...process.env, PORT: String(PORT) },
      stdio: 'ignore',
    });
    await waitForHealth();
  });

  after(async () => {
    if (createdOrderId && adminToken) {
      await fetch(`${BASE}/api/admin/orders/${createdOrderId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    serverProc?.kill();
  });

  it('returns health status, security headers, and seeded products', async () => {
    const healthRes = await fetch(`${BASE}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');

    const res = await fetch(`${BASE}/api/products`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(Array.isArray(data.products));
    assert.ok(data.products.length >= 16);
    for (const prod of data.products.slice(0, 16)) {
      assert.ok(prod.colorImages, `API product ${prod.id} missing colorImages`);
      for (const color of prod.colors) {
        assert.ok(prod.colorImages[color], `API product ${prod.id} missing colorImages[${color}]`);
      }
    }

    const nimbusRes = await fetch(`${BASE}/api/products/13`);
    assert.equal(nimbusRes.status, 200);
    const nimbusData = await nimbusRes.json();
    assert.equal(nimbusData.product.colorImages?.Blue, '/images/gel-nimbus-blue.jpg');
    assert.equal(nimbusData.product.colorImages?.Black, '/images/gel-nimbus-black.jpg');
  });

  it('supports forgot-password and reset-password lifecycle', async () => {
    const email = `reset_${Date.now()}@example.com`;
    const regRes = await fetch(`${BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Reset Tester', email, password: 'Password1' }),
    });
    assert.equal(regRes.status, 201);

    const fpRes = await fetch(`${BASE}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    assert.equal(fpRes.status, 200);
    const fpData = await fpRes.json();
    assert.ok(fpData.devResetToken);

    const rpRes = await fetch(`${BASE}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: fpData.devResetToken, password: 'NewPassword2' }),
    });
    assert.equal(rpRes.status, 200);

    const loginRes = await fetch(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'NewPassword2' }),
    });
    assert.equal(loginRes.status, 200);
  });

  it('returns 404 for unknown product id', async () => {
    const res = await fetch(`${BASE}/api/products/nonexistent-id`);
    assert.equal(res.status, 404);
  });

  it('authenticates seeded admin and loads admin stats', async () => {
    const loginRes = await fetch(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@shoekart.in', password: 'Admin@123' }),
    });
    assert.equal(loginRes.status, 200);
    const loginData = await loginRes.json();
    adminToken = loginData.token;
    assert.equal(loginData.user.role, 'admin');

    const statsRes = await fetch(`${BASE}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${loginData.token}` },
    });
    assert.equal(statsRes.status, 200);
    const statsData = await statsRes.json();
    assert.ok(statsData.stats.products >= 16);
  });

  it('rejects UPI order without payment verification details', async () => {
    const res = await fetch(`${BASE}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: { name: 'Test', email: 'test@example.com' },
        address: 'MG Road, Bengaluru',
        payment: 'UPI',
        items: [{ key: '1-9-Black', productId: '1', name: 'Air Jordan II Retro', price: 1599, size: 9, color: 'Black', quantity: 1 }],
      }),
    });
    assert.equal(res.status, 400);
  });

  it('creates payment order, places paid order, and restores stock on cancel', async () => {
    const loginRes = await fetch(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@shoekart.in', password: 'Admin@123' }),
    });
    const { token } = await loginRes.json();
    adminToken = token;

    const beforeProd = await (await fetch(`${BASE}/api/products/1`)).json();
    const initialStock = beforeProd.product.stock;

    const item = {
      key: '1-9-Black',
      productId: '1',
      name: beforeProd.product.name,
      brand: beforeProd.product.brand,
      price: beforeProd.product.price,
      size: 9,
      color: 'Black',
      quantity: 2,
    };

    const payRes = await fetch(`${BASE}/api/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [item], promoCode: 'STEPUP10' }),
    });
    assert.equal(payRes.status, 200);
    const gateway = await payRes.json();
    assert.ok(gateway.razorpayOrderId);

    const orderRes = await fetch(`${BASE}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        customer: { name: 'ShoeKart Admin', email: 'admin@shoekart.in', phone: '9999999999' },
        address: 'Bengaluru 560001',
        payment: 'UPI',
        promoCode: 'STEPUP10',
        paymentDetails: {
          razorpayOrderId: gateway.razorpayOrderId,
          razorpayPaymentId: 'pay_test_123',
        },
        items: [item],
      }),
    });
    assert.equal(orderRes.status, 201);
    const { order } = await orderRes.json();
    createdOrderId = order.orderId;
    assert.equal(order.paymentStatus, 'Paid');

    const afterOrderProd = await (await fetch(`${BASE}/api/products/1`)).json();
    assert.equal(afterOrderProd.product.stock, initialStock - 2);

    const cancelRes = await fetch(`${BASE}/api/orders/${order.orderId}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(cancelRes.status, 200);
    const cancelled = await cancelRes.json();
    assert.equal(cancelled.order.status, 'Cancelled');
    assert.equal(cancelled.order.paymentStatus, 'Refunded');

    const afterCancelProd = await (await fetch(`${BASE}/api/products/1`)).json();
    assert.equal(afterCancelProd.product.stock, initialStock);
  });
});
