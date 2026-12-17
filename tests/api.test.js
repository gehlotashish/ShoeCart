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

  it('authenticates seeded admin, verifies /api/auth/me persistence, rejects bad password, and checks CORS', async () => {
    const preflightAllowed = await fetch(`${BASE}/api/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://shoecart-ten.vercel.app',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type,Authorization',
      },
    });
    assert.equal(preflightAllowed.status, 204);
    assert.equal(
      preflightAllowed.headers.get('access-control-allow-origin'),
      'https://shoecart-ten.vercel.app'
    );
    assert.equal(preflightAllowed.headers.get('access-control-allow-credentials'), 'true');

    const preflightBlocked = await fetch(`${BASE}/api/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://evil.example.com',
        'Access-Control-Request-Method': 'POST',
      },
    });
    assert.equal(preflightBlocked.headers.get('access-control-allow-origin'), null);

    const badLoginRes = await fetch(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@shoekart.in', password: 'WrongPassword!' }),
    });
    assert.equal(badLoginRes.status, 401);
    const badLoginData = await badLoginRes.json();
    assert.equal(badLoginData.message, 'Invalid email or password.');

    const loginRes = await fetch(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@shoekart.in', password: 'Admin@123' }),
    });
    assert.equal(loginRes.status, 200);
    const loginData = await loginRes.json();
    adminToken = loginData.token;
    assert.ok(adminToken);
    assert.equal(loginData.user.role, 'admin');

    const meRes = await fetch(`${BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(meRes.status, 200);
    const meData = await meRes.json();
    assert.equal(meData.user.email, 'admin@shoekart.in');
    assert.equal(meData.user.role, 'admin');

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
    const { order, notification } = await orderRes.json();
    createdOrderId = order.orderId;
    assert.equal(order.paymentStatus, 'Paid');
    assert.equal(typeof notification?.emailSent, 'boolean');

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

  it('supports admin variant create/edit, blocks duplicate reviews, and persists saved addresses', async () => {
    const tempId = `test-variant-${Date.now()}`;
    const createRes = await fetch(`${BASE}/api/admin/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        id: tempId,
        name: 'Variant Test Sneaker',
        brand: 'Nike',
        category: 'Running',
        price: 1999,
        oldPrice: 2499,
        colors: ['Blue', 'Black'],
        sizes: [8, 9],
        colorImages: { Blue: '/images/vomero-blue.jpg' },
        images: ['/images/vomero-blue.jpg'],
        stock: 5,
      }),
    });
    assert.equal(createRes.status, 201);

    try {
      const updateRes = await fetch(`${BASE}/api/admin/products/${tempId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          colors: ['Black', 'Red'],
          sizes: [7, 10, 8],
          colorImages: {
            Black: '/images/vomero-blue.jpg',
            Red: '/images/vomero-red.jpg',
          },
          images: ['/images/vomero-blue.jpg'],
        }),
      });
      assert.equal(updateRes.status, 200);
      const { product } = await updateRes.json();
      assert.deepEqual(product.colors, ['Black', 'Red']);
      assert.deepEqual(product.sizes, [7, 8, 10]);
      assert.equal(product.colorImages.Red, '/images/vomero-red.jpg');
      assert.ok(product.images.includes('/images/vomero-red.jpg'));

      const firstReview = await fetch(`${BASE}/api/products/${tempId}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ rating: 5, comment: 'Great comfort and colorway!' }),
      });
      assert.equal(firstReview.status, 201);

      const dupReview = await fetch(`${BASE}/api/products/${tempId}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ rating: 4, comment: 'Duplicate review attempt' }),
      });
      assert.equal(dupReview.status, 409);

      const userEmail = `addr_${Date.now()}@example.com`;
      const regRes = await fetch(`${BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Addr Tester', email: userEmail, password: 'Password1' }),
      });
      assert.equal(regRes.status, 201);
      const { token: userToken } = await regRes.json();

      const addrPut = await fetch(`${BASE}/api/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({
          addresses: [
            { label: 'Home', street: '12 MG Road', city: 'Bengaluru', pincode: '560001' },
            { label: 'Work', street: '45 Outer Ring Rd', city: 'Bengaluru', pincode: '560103', isDefault: true },
          ],
        }),
      });
      assert.equal(addrPut.status, 200);
      const addrData = await addrPut.json();
      assert.equal(addrData.user.addresses.length, 2);
      assert.equal(addrData.user.addresses[1].isDefault, true);
    } finally {
      await fetch(`${BASE}/api/admin/products/${tempId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
  });
});
