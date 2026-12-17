import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle, CreditCard, FileText, MailCheck, ShieldCheck, Smartphone, Banknote, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useProducts } from '../context/ProductsContext';
import { useToast } from '../context/ToastContext';
import { formatPrice } from '../data/products';
import { apiRequest } from '../utils/api';
import InvoiceModal from '../components/InvoiceModal';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const PAYMENT_OPTIONS = [
  { id: 'COD', label: 'Cash on Delivery', sub: 'Pay at doorstep', icon: Banknote },
  { id: 'UPI', label: 'UPI Instant', sub: 'GPay / PhonePe', icon: Smartphone },
  { id: 'Card', label: 'Credit / Debit', sub: 'Visa / Mastercard', icon: CreditCard },
];

/**
 * Checkout page supporting COD and Razorpay (with local test-simulation fallback).
 */
export default function Checkout() {
  const { items, subtotal, promoCode, promoDiscount, deliveryCharge, total, clearCart } = useCart();
  const { user, isAuthenticated } = useAuth();
  const { refreshProducts } = useProducts();
  const { showToast } = useToast();

  const savedAddresses = user?.addresses || [];
  const defaultAddr = savedAddresses.find((a) => a.isDefault) || savedAddresses[0] || null;

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: defaultAddr?.phone || user?.phone || '',
    address: defaultAddr?.street || '',
    city: defaultAddr?.city || '',
    pincode: defaultAddr?.pincode || '',
    payment: 'COD',
  });

  const applySavedAddress = (addr) => {
    setForm((prev) => ({
      ...prev,
      address: addr.street || '',
      city: addr.city || '',
      pincode: addr.pincode || '',
      phone: addr.phone || prev.phone,
    }));
  };
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [emailStatus, setEmailStatus] = useState(null);
  const [showInvoice, setShowInvoice] = useState(false);
  const [simGateway, setSimGateway] = useState(null);

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const finalizeOrder = async (paymentDetails = {}) => {
    const data = await apiRequest('/api/orders', {
      method: 'POST',
      body: {
        customer: { name: form.name, email: form.email, phone: form.phone },
        address: `${form.address}, ${form.city} ${form.pincode}`.trim(),
        payment: form.payment,
        promoCode,
        paymentDetails,
        items,
      },
    });
    clearCart();
    refreshProducts();
    setPlacedOrder(data.order);
    setEmailStatus(data.notification || null);
    showToast('Order placed successfully!');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.address.trim() || !form.city.trim()) {
      showToast('Please fill in all required shipping fields', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (form.payment === 'COD') {
        await finalizeOrder();
        return;
      }

      const gateway = await apiRequest('/api/payments/create-order', {
        method: 'POST',
        body: { items, promoCode },
      });

      if (gateway.mode === 'test-sim') {
        setSimGateway(gateway);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        showToast('Unable to load Razorpay Checkout SDK', 'error');
        return;
      }

      const rzp = new window.Razorpay({
        key: gateway.keyId,
        amount: gateway.amount,
        currency: gateway.currency,
        name: 'ShoeKart',
        description: `Order Payment (${items.length} items)`,
        order_id: gateway.razorpayOrderId,
        prefill: { name: form.name, email: form.email, contact: form.phone },
        handler: async (resp) => {
          try {
            await finalizeOrder({
              razorpayOrderId: resp.razorpay_order_id,
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
            });
          } catch (err) {
            showToast(err.message || 'Payment verification failed', 'error');
          }
        },
        theme: { color: '#0f1014' },
      });
      rzp.open();
    } catch (err) {
      showToast(err.message || 'Failed to place order', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmSimPayment = async () => {
    if (!simGateway) return;
    setSubmitting(true);
    try {
      await finalizeOrder({
        razorpayOrderId: simGateway.razorpayOrderId,
        razorpayPaymentId: `pay_sim_${Date.now().toString(36)}`,
      });
      setSimGateway(null);
    } catch (err) {
      showToast(err.message || 'Payment failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <main className="page">
        <div className="container" style={{ padding: '4rem 0', textAlign: 'center', maxWidth: 580 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              background: 'var(--success-soft)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem',
            }}
          >
            <CheckCircle size={40} color="#16a34a" />
          </div>
          <h1 className="section-title">Order Confirmed!</h1>
          <p className="section-sub" style={{ marginBottom: '1.15rem' }}>
            Thank you, {placedOrder.customer.name}. Your order{' '}
            <strong>{placedOrder.orderId}</strong> for <strong>{formatPrice(placedOrder.total)}</strong>{' '}
            ({placedOrder.payment} · {placedOrder.paymentStatus}) has been saved.
          </p>
          {emailStatus?.emailSent && (
            <div style={{ marginBottom: '1.5rem' }}>
              <span className="status-pill status-pill--delivered" style={{ padding: '0.4rem 0.9rem', fontSize: '0.82rem' }}>
                <MailCheck size={15} /> Order receipt emailed to {placedOrder.customer.email}
              </span>
            </div>
          )}
          <div style={{ display: 'flex', gap: '0.85rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-accent" onClick={() => setShowInvoice(true)}>
              <FileText size={16} /> View / Print Invoice
            </button>
            {isAuthenticated && (
              <Link to="/profile" className="btn btn-primary">
                View Orders
              </Link>
            )}
            <Link to="/shop" className="btn btn-outline">
              Continue Shopping
            </Link>
          </div>
        </div>
        <InvoiceModal order={showInvoice ? placedOrder : null} onClose={() => setShowInvoice(false)} />
      </main>
    );
  }

  if (!items.length) {
    return (
      <main className="page">
        <div className="container" style={{ padding: '5rem 0', textAlign: 'center' }}>
          <h1 className="section-title">Nothing to Checkout</h1>
          <p className="section-sub">Add items to your cart before checking out.</p>
          <Link to="/shop" className="btn btn-primary">
            Go to Shop
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <div style={{ marginBottom: '1.75rem' }}>
          <span className="eyebrow-tag eyebrow-tag--dark" style={{ marginBottom: '0.6rem' }}>
            Step 1: Shipping · Step 2: Payment
          </span>
          <h1 className="section-title" style={{ margin: 0 }}>
            Secure Checkout
          </h1>
        </div>

        <div className="commerce-layout">
          <form className="form-page" style={{ maxWidth: '100%', margin: 0 }} onSubmit={handleSubmit}>
            <h2 style={{ marginTop: 0, fontFamily: 'var(--font-display)' }}>Shipping Details</h2>

            {savedAddresses.length > 0 && (
              <div style={{ marginBottom: '1.15rem' }}>
                <span style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-600)', marginBottom: '0.45rem' }}>
                  Use Saved Address
                </span>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  {savedAddresses.map((addr, idx) => {
                    const active = form.address === addr.street && form.city === addr.city;
                    return (
                      <button
                        key={addr._id || idx}
                        type="button"
                        onClick={() => applySavedAddress(addr)}
                        className={active ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm'}
                      >
                        {addr.label || 'Address'} · {addr.city}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0 1rem' }}>
              <div>
                <label htmlFor="co-name">Full Name *</label>
                <input id="co-name" required value={form.name} onChange={update('name')} />
              </div>
              <div>
                <label htmlFor="co-email">Email *</label>
                <input id="co-email" type="email" required value={form.email} onChange={update('email')} />
              </div>
            </div>

            <label htmlFor="co-phone">Phone *</label>
            <input id="co-phone" type="tel" required value={form.phone} onChange={update('phone')} />

            <label htmlFor="co-address">Street Address *</label>
            <textarea id="co-address" rows={2} required value={form.address} onChange={update('address')} />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label htmlFor="co-city">City *</label>
                <input id="co-city" required value={form.city} onChange={update('city')} />
              </div>
              <div>
                <label htmlFor="co-pin">PIN Code *</label>
                <input id="co-pin" required value={form.pincode} onChange={update('pincode')} />
              </div>
            </div>

            <span style={{ display: 'block', fontWeight: 700, fontSize: '0.9rem', margin: '0.5rem 0 0.65rem' }}>
              Payment Method
            </span>
            <div className="payment-options" role="radiogroup" aria-label="Payment method">
              {PAYMENT_OPTIONS.map(({ id, label, sub, icon: Icon }) => {
                const selected = form.payment === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setForm((prev) => ({ ...prev, payment: id }))}
                    className={`payment-option-card ${selected ? 'is-selected' : ''}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Icon size={18} color={selected ? 'var(--secondary)' : 'var(--gray-600)'} />
                      {selected && (
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: 'var(--black)',
                          }}
                        />
                      )}
                    </div>
                    <strong style={{ fontSize: '0.88rem', marginTop: '0.2rem' }}>{label}</strong>
                    <span style={{ fontSize: '0.74rem', color: 'var(--gray-600)' }}>{sub}</span>
                  </button>
                );
              })}
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.25rem' }} disabled={submitting}>
              {submitting
                ? 'Processing...'
                : form.payment === 'COD'
                  ? `Place Order (${formatPrice(total)})`
                  : `Pay ${formatPrice(total)} via ${form.payment}`}
            </button>
          </form>

          <aside className="summary-card">
            <h2 style={{ marginTop: 0, fontFamily: 'var(--font-display)' }}>Order Summary</h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1rem', display: 'grid', gap: '0.75rem' }}>
              {items.map((item) => {
                const isStudioJpg = /\.jpe?g(\?|$)/i.test(item.image || '');
                return (
                  <li
                    key={item.key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      paddingBottom: '0.75rem',
                      borderBottom: '1px solid var(--gray-200)',
                      fontSize: '0.88rem',
                    }}
                  >
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 10,
                        background: 'var(--white)',
                        border: '1px solid var(--gray-200)',
                        overflow: 'hidden',
                        flexShrink: 0,
                      }}
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        style={{ width: '100%', height: '100%', objectFit: isStudioJpg ? 'cover' : 'contain' }}
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong style={{ display: 'block', lineHeight: 1.3 }}>{item.name}</strong>
                      <span style={{ fontSize: '0.76rem', color: 'var(--gray-600)' }}>
                        UK {item.size} · {item.color} × {item.quantity}
                      </span>
                    </div>
                    <strong style={{ fontFamily: 'var(--font-display)' }}>
                      {formatPrice(item.price * item.quantity)}
                    </strong>
                  </li>
                );
              })}
            </ul>
            <div style={{ display: 'grid', gap: '0.55rem', fontSize: '0.92rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--gray-600)' }}>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {promoDiscount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a', fontWeight: 700 }}>
                  <span>Promo ({promoCode})</span>
                  <span>-{formatPrice(promoDiscount)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--gray-600)' }}>Delivery</span>
                <span>{deliveryCharge ? formatPrice(deliveryCharge) : 'Free'}</span>
              </div>
              <hr style={{ border: 'none', borderTop: '1px solid var(--gray-200)', margin: '0.25rem 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.16rem' }}>
                <strong>Total</strong>
                <strong style={{ fontFamily: 'var(--font-display)' }}>{formatPrice(total)}</strong>
              </div>
            </div>
            <p style={{ margin: '1rem 0 0', fontSize: '0.78rem', color: 'var(--gray-600)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={15} color="#16a34a" />
              256-bit encrypted checkout · 100% authentic guarantee
            </p>
          </aside>
        </div>
      </div>

      <AnimatePresence>
        {simGateway && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Test Payment Gateway"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 2600,
              background: 'rgba(12, 13, 18, 0.62)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
            }}
          >
            <motion.div
              className="modal-card-scroll"
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background: '#fff',
                borderRadius: 'var(--radius-lg)',
                maxWidth: 420,
                width: '100%',
                padding: '1.75rem',
                position: 'relative',
                boxShadow: 'var(--shadow-hover)',
              }}
            >
              <button
                type="button"
                className="navbar__icon"
                onClick={() => setSimGateway(null)}
                aria-label="Cancel payment"
                style={{ position: 'absolute', top: 14, right: 14 }}
              >
                <X size={18} />
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: '0.75rem' }}>
                <CreditCard size={22} color="var(--secondary)" />
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontFamily: 'var(--font-display)' }}>
                  Razorpay Test Mode
                </h2>
              </div>
              <p style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: 'var(--gray-600)' }}>
                Gateway Ref: <strong>{simGateway.razorpayOrderId}</strong>
                <br />
                Method: <strong>{form.payment}</strong>
              </p>
              <div
                style={{
                  background: 'var(--gray-100)',
                  padding: '1rem',
                  borderRadius: 'var(--radius)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1.25rem',
                }}
              >
                <span>Payable Amount</span>
                <strong style={{ fontSize: '1.25rem', fontFamily: 'var(--font-display)' }}>
                  {formatPrice(simGateway.total)}
                </strong>
              </div>
              <p style={{ margin: '0 0 1rem', fontSize: '0.78rem', color: 'var(--gray-600)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={15} color="#16a34a" />
                Demo gateway active (add RAZORPAY_KEY_ID in backend/.env for live Razorpay popup)
              </p>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={submitting}
                  onClick={confirmSimPayment}
                >
                  {submitting ? 'Confirming...' : 'Authorize Test Payment'}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setSimGateway(null)}>
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
