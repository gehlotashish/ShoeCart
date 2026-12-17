import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { evaluatePromo } from '../frontend/src/utils/promos.js';
import { filterProducts, searchProducts, sortProducts } from '../frontend/src/utils/filters.js';
import { apiRequest, buildApiUrl } from '../frontend/src/utils/api.js';
import { computeAddToCart, getAvailableStockForProduct } from '../frontend/src/utils/cartHelpers.js';
import { products } from '../frontend/src/data/products.js';
import { buildOrderEmailContent, buildOwnerOrderEmailContent, sendOrderConfirmationEmail } from '../backend/utils/mailer.js';

describe('evaluatePromo', () => {
  it('applies SUMMER50 percentage discount with cap for orders >= 999', () => {
    const res = evaluatePromo('summer50', 2000);
    assert.equal(res.valid, true);
    assert.equal(res.promoDiscount, 300);
    assert.equal(res.deliveryCharge, 0);
  });

  it('rejects SUMMER50 below minimum subtotal', () => {
    const res = evaluatePromo('SUMMER50', 500);
    assert.equal(res.valid, false);
    assert.equal(res.promoDiscount, 0);
  });

  it('waives delivery fee for FREESHIP', () => {
    const res = evaluatePromo('FREESHIP', 899);
    assert.equal(res.valid, true);
    assert.equal(res.deliveryCharge, 0);
  });
});

describe('product filters and sorting', () => {
  it('filters by category and brand', () => {
    const filtered = filterProducts(products, { category: 'Running', brand: ['Nike'] });
    assert.ok(filtered.length > 0);
    assert.ok(filtered.every((p) => p.category === 'Running' && p.brand === 'Nike'));
  });

  it('searches by name or brand case-insensitively', () => {
    const hits = searchProducts(products, 'jordan');
    assert.ok(hits.some((p) => p.brand === 'Jordan'));
  });

  it('sorts ascending by price', () => {
    const sorted = sortProducts(products, 'price-asc');
    for (let i = 1; i < sorted.length; i++) {
      assert.ok(sorted[i].price >= sorted[i - 1].price);
    }
  });
});

describe('3D GLB assets', () => {
  it('assigns valid binary glTF 2.0 .glb models to products and hero', () => {
    const seen = new Set(['/models/hero-sneaker.glb']);
    for (const p of products) {
      assert.ok(p.model3d && p.model3d.endsWith('.glb'), `Missing model3d on product ${p.id}`);
      seen.add(p.model3d);
    }
    for (const rel of seen) {
      const filePath = path.resolve('frontend/public', rel.replace(/^\//, ''));
      const buf = fs.readFileSync(filePath);
      assert.equal(buf.readUInt32LE(0), 0x46546c67, `${rel} missing glTF magic`);
      assert.equal(buf.readUInt32LE(4), 2, `${rel} must be glTF version 2`);
      const jsonLen = buf.readUInt32LE(12);
      assert.ok(buf.length >= 20 + jsonLen, `${rel} truncated GLB payload`);
      if (rel === '/models/hero-sneaker.glb') {
        assert.ok(buf.length < 6 * 1024 * 1024, `hero-sneaker.glb exceeds 6 MiB budget (${buf.length} bytes)`);
      }
    }
  });
});

describe('Product color image variants & 3D restriction', () => {
  it('provides distinct studio JPG images and complete colorImages for every single product', () => {
    assert.equal(products.length, 16);
    for (const p of products) {
      assert.ok(p.colors?.length >= 2, `Expected multiple colors on product ${p.id}`);
      assert.ok(p.colorImages && typeof p.colorImages === 'object', `Missing colorImages on product ${p.id}`);

      const seenUrls = new Set();
      for (const color of p.colors) {
        const imgUrl = p.colorImages[color];
        assert.ok(imgUrl, `Missing colorImages entry for "${color}" on product ${p.id}`);
        assert.match(imgUrl, /^\/images\/.*\.jpg$/i, `Old or non-JPG image on product ${p.id}: ${imgUrl}`);
        assert.equal(seenUrls.has(imgUrl), false, `Duplicate color image ${imgUrl} on product ${p.id}`);
        seenUrls.add(imgUrl);

        const filePath = path.resolve('frontend', imgUrl.replace(/^\//, ''));
        assert.ok(fs.existsSync(filePath), `Missing color image file: ${filePath}`);
        assert.ok(fs.statSync(filePath).size > 20000, `Suspiciously small image: ${filePath}`);
      }
      for (const imgUrl of p.images) {
        assert.match(imgUrl, /^\/images\/.*\.jpg$/i, `Legacy image remains on product ${p.id}: ${imgUrl}`);
      }
    }
  });

  it('keeps zero references to removed old PNG assets in frontend/backend sources', () => {
    const legacy = ['main.png', 'shoe1.png', 'removebg-preview'];
    const filesToCheck = [
      'frontend/src/data/products.js',
      'backend/data/products.js',
      'frontend/src/pages/Offers.jsx',
      'frontend/src/pages/About.jsx',
      'frontend/src/pages/Admin.jsx',
      'backend/routes/admin.js',
    ];
    for (const rel of filesToCheck) {
      const src = fs.readFileSync(path.resolve(rel), 'utf8');
      for (const token of legacy) {
        assert.equal(src.includes(token), false, `Found removed asset "${token}" in ${rel}`);
      }
    }
  });

  it('keeps Product3DViewer restricted to Dashboard/Home and excluded from ProductDetails', () => {
    const detailsSrc = fs.readFileSync(path.resolve('frontend/src/pages/ProductDetails.jsx'), 'utf8');
    const heroSrc = fs.readFileSync(path.resolve('frontend/src/components/Hero.jsx'), 'utf8');
    assert.equal(detailsSrc.includes('Product3DViewer'), false);
    assert.equal(detailsSrc.includes('3D View'), false);
    assert.equal(heroSrc.includes('Product3DViewer'), true);
  });

  it('never exposes admin passwords or secrets in frontend source files', () => {
    const adminSrc = fs.readFileSync(path.resolve('frontend/src/pages/Admin.jsx'), 'utf8');
    const loginSrc = fs.readFileSync(path.resolve('frontend/src/pages/Login.jsx'), 'utf8');
    assert.equal(adminSrc.includes('Admin@123'), false);
    assert.equal(loginSrc.includes('Admin@123'), false);
    assert.equal(adminSrc.includes('shoekart_dev_secret'), false);
  });
});

describe('API client error mapping and URL normalization', () => {
  it('normalizes paths without double slashes', () => {
    assert.equal(buildApiUrl('/api/auth/login'), '/api/auth/login');
    assert.equal(buildApiUrl('api/auth/login'), '/api/auth/login');
  });

  it('maps network failures, 404 HTML/auth errors, 401, and 5xx cleanly without raw Failed to fetch', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

    try {
      globalThis.fetch = async () => {
        throw new TypeError('Failed to fetch');
      };
      await assert.rejects(
        () => apiRequest('/api/auth/login', { method: 'POST', body: {} }),
        (err) => err.message.includes('Backend unavailable') && !err.message.includes('Failed to fetch')
      );

      globalThis.fetch = async () =>
        new Response('<html><body>SPA</body></html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        });
      await assert.rejects(
        () => apiRequest('/api/auth/login', { method: 'POST', body: {} }),
        /Authentication endpoint not found/
      );

      globalThis.fetch = async () =>
        new Response('', { status: 404, headers: { 'content-type': 'text/plain' } });
      await assert.rejects(
        () => apiRequest('/api/auth/login', { method: 'POST', body: {} }),
        /Authentication endpoint not found \(404\)/
      );

      globalThis.fetch = async () =>
        new Response('', { status: 503, headers: { 'content-type': 'text/plain' } });
      await assert.rejects(
        () => apiRequest('/api/auth/login', { method: 'POST', body: {} }),
        /Backend unavailable/
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

describe('Cart stock enforcement helpers', () => {
  const sampleProd = {
    id: '99',
    name: 'Stock Test Shoe',
    brand: 'Nike',
    price: 1999,
    oldPrice: 2499,
    images: ['/images/vomero-blue.jpg'],
    stock: 3,
  };

  it('blocks adding out-of-stock products', () => {
    const res = computeAddToCart([], { ...sampleProd, stock: 0 }, 9, 'Blue', 1);
    assert.equal(res.ok, false);
    assert.equal(res.reason, 'out_of_stock');
    assert.equal(res.items.length, 0);
  });

  it('clamps quantities across variants of the same product and computes remaining room', () => {
    const step1 = computeAddToCart([], sampleProd, 8, 'Black', 2);
    assert.equal(step1.ok, true);
    assert.equal(step1.added, 2);
    assert.equal(getAvailableStockForProduct(step1.items, '99', 3), 1);

    const step2 = computeAddToCart(step1.items, sampleProd, 9, 'White', 5);
    assert.equal(step2.ok, true);
    assert.equal(step2.added, 1);
    assert.equal(step2.clamped, true);

    const step3 = computeAddToCart(step2.items, sampleProd, 10, 'Red', 1);
    assert.equal(step3.ok, false);
    assert.equal(step3.reason, 'stock_limit');
    assert.equal(getAvailableStockForProduct(step2.items, '99', 3, '99-8-Black'), 2);
  });
});

describe('Order confirmation email builder & dispatcher', () => {
  const sampleOrder = {
    orderId: 'SK-TEST-101',
    customer: { name: 'Aarav <script>alert(1)</script>', email: 'aarav@example.com', phone: '9876543210' },
    address: '12 MG Road, Bengaluru 560001',
    payment: 'COD',
    paymentStatus: 'COD',
    items: [
      { name: 'Air Jordan II Retro', size: 9, color: 'Black', quantity: 2, price: 1599 },
    ],
    subtotal: 3198,
    promoCode: 'SUMMER50',
    promoDiscount: 480,
    deliveryCharge: 0,
    total: 2718,
  };

  it('builds escaped HTML and plaintext receipt for both customer and shop owner', () => {
    const cust = buildOrderEmailContent(sampleOrder);
    assert.match(cust.subject, /^Order Confirmed \(SK-TEST-101\)/);
    assert.match(cust.text, /Air Jordan II Retro/);
    assert.match(cust.text, /SUMMER50/);
    assert.match(cust.html, /SK-TEST-101/);
    assert.equal(cust.html.includes('<script>alert(1)</script>'), false);
    assert.ok(cust.html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));

    const owner = buildOwnerOrderEmailContent(sampleOrder);
    assert.match(owner.subject, /^New Order Received \(SK-TEST-101\)/);
    assert.match(owner.html, /New Order Received/);
    assert.match(owner.html, /aarav@example\.com/);
  });

  it('falls back gracefully when SMTP credentials are missing', async () => {
    const res = await sendOrderConfirmationEmail(sampleOrder, { env: {} });
    assert.deepEqual(res, { emailSent: false, adminEmailSent: false, mode: 'disabled' });
  });

  it('dispatches confirmation email to customer and order-received email to shop owner', async () => {
    const sentPayloads = [];
    const mockTransport = {
      async sendMail(payload) {
        sentPayloads.push(payload);
        return { messageId: `mock-${sentPayloads.length}` };
      },
    };
    const res = await sendOrderConfirmationEmail(sampleOrder, {
      transport: mockTransport,
      env: { SMTP_USER: 'store@shoekart.in', SMTP_FROM: 'ShoeKart', ADMIN_NOTIFY_EMAIL: 'gehlotashish5000@gmail.com' },
    });
    assert.deepEqual(res, { emailSent: true, adminEmailSent: true, mode: 'smtp' });
    assert.equal(sentPayloads.length, 2);

    assert.equal(sentPayloads[0].from, 'ShoeKart <store@shoekart.in>');
    assert.equal(sentPayloads[0].to, 'aarav@example.com');
    assert.match(sentPayloads[0].subject, /^Order Confirmed \(SK-TEST-101\)/);

    assert.equal(sentPayloads[1].from, 'ShoeKart <store@shoekart.in>');
    assert.equal(sentPayloads[1].to, 'gehlotashish5000@gmail.com');
    assert.equal(sentPayloads[1].replyTo, 'aarav@example.com');
    assert.match(sentPayloads[1].subject, /^New Order Received \(SK-TEST-101\)/);
  });
});
