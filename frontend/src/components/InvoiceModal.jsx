import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Printer, X } from 'lucide-react';
import { formatPrice } from '../data/products';

/**
 * Printable and downloadable tax/order invoice modal for a completed order.
 */
export default function InvoiceModal({ order, onClose }) {
  useEffect(() => {
    if (!order) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [order, onClose]);

  const handleDownload = () => {
    if (!order) return;
    const lines = [
      'SHOEKART — ORDER INVOICE',
      `Order ID: ${order.orderId}`,
      `Date: ${new Date(order.createdAt).toLocaleString()}`,
      `Status: ${order.status}`,
      `Payment: ${order.payment} (${order.paymentStatus || 'COD'})`,
      order.paymentDetails?.razorpayPaymentId
        ? `Payment Ref: ${order.paymentDetails.razorpayPaymentId}`
        : null,
      '',
      `Customer: ${order.customer?.name} (${order.customer?.email})`,
      `Address: ${order.address}`,
      '',
      'ITEMS:',
      ...order.items.map(
        (i) =>
          `- ${i.name} (UK ${i.size}, ${i.color}) x ${i.quantity} = ₹${(
            i.price * i.quantity
          ).toLocaleString('en-IN')}`
      ),
      '',
      `Subtotal: ₹${order.subtotal.toLocaleString('en-IN')}`,
      order.promoDiscount > 0
        ? `Promo (${order.promoCode}): -₹${order.promoDiscount.toLocaleString('en-IN')}`
        : null,
      `Delivery: ${order.deliveryCharge ? `₹${order.deliveryCharge}` : 'Free'}`,
      `GRAND TOTAL: ₹${order.total.toLocaleString('en-IN')}`,
    ].filter(Boolean);

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ShoeKart-Invoice-${order.orderId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AnimatePresence>
      {order && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Invoice ${order.orderId}`}
          onClick={onClose}
          className="invoice-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2700,
            background: 'rgba(12, 13, 18, 0.62)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <motion.div
            className="invoice-printable"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: '#fff',
              borderRadius: 'var(--radius-lg)',
              maxWidth: 660,
              width: '100%',
              maxHeight: '90vh',
              overflow: 'auto',
              padding: '2rem',
              position: 'relative',
              boxShadow: 'var(--shadow-hover)',
            }}
          >
        <button
          type="button"
          className="navbar__icon no-print"
          onClick={onClose}
          aria-label="Close invoice"
          style={{ position: 'absolute', top: 16, right: 16 }}
        >
          <X size={18} />
        </button>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem',
            borderBottom: '2px solid var(--black)',
            paddingBottom: '1rem',
            marginBottom: '1.25rem',
          }}
        >
          <div>
            <span className="navbar__logo" style={{ fontSize: '1.5rem' }}>
              <b>S</b>hoe<b>K</b><span>art</span>
            </span>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.82rem', color: 'var(--gray-600)' }}>
              Order Tax Receipt
            </p>
          </div>
          <div style={{ textAlign: 'right', fontSize: '0.85rem' }}>
            <strong style={{ display: 'block', fontSize: '0.95rem' }}>{order.orderId}</strong>
            <span style={{ color: 'var(--gray-600)' }}>
              {new Date(order.createdAt).toLocaleString()}
            </span>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1rem',
            marginBottom: '1.25rem',
            fontSize: '0.88rem',
          }}
        >
          <div>
            <strong style={{ display: 'block', marginBottom: 2 }}>Billed To</strong>
            <span>{order.customer?.name}</span>
            <br />
            <span style={{ color: 'var(--gray-600)' }}>{order.customer?.email}</span>
            {order.customer?.phone && (
              <>
                <br />
                <span style={{ color: 'var(--gray-600)' }}>{order.customer.phone}</span>
              </>
            )}
          </div>
          <div>
            <strong style={{ display: 'block', marginBottom: 2 }}>Shipping &amp; Payment</strong>
            <span>{order.address}</span>
            <br />
            <span style={{ color: 'var(--gray-600)' }}>
              {order.payment} · {order.paymentStatus || 'COD'} · Order: {order.status}
            </span>
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--gray-300)', textAlign: 'left' }}>
              <th style={{ padding: '0.5rem 0' }}>Item</th>
              <th style={{ padding: '0.5rem 0' }}>Variant</th>
              <th style={{ padding: '0.5rem 0', textAlign: 'center' }}>Qty</th>
              <th style={{ padding: '0.5rem 0', textAlign: 'right' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.key} style={{ borderBottom: '1px solid var(--gray-200)' }}>
                <td style={{ padding: '0.6rem 0', fontWeight: 600 }}>{item.name}</td>
                <td style={{ padding: '0.6rem 0', color: 'var(--gray-600)' }}>
                  UK {item.size} · {item.color}
                </td>
                <td style={{ padding: '0.6rem 0', textAlign: 'center' }}>{item.quantity}</td>
                <td style={{ padding: '0.6rem 0', textAlign: 'right', fontWeight: 700 }}>
                  {formatPrice(item.price * item.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: 'grid', gap: '0.4rem', fontSize: '0.9rem', maxWidth: 280, marginLeft: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Subtotal</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>
          {order.promoDiscount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a' }}>
              <span>Promo ({order.promoCode})</span>
              <span>-{formatPrice(order.promoDiscount)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Delivery</span>
            <span>{order.deliveryCharge ? formatPrice(order.deliveryCharge) : 'Free'}</span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '1.1rem',
              borderTop: '2px solid var(--black)',
              paddingTop: '0.5rem',
              marginTop: '0.25rem',
            }}
          >
            <strong>Total</strong>
            <strong>{formatPrice(order.total)}</strong>
          </div>
        </div>

        <div className="no-print" style={{ display: 'flex', gap: '0.75rem', marginTop: '1.75rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={16} /> Print / Save PDF
          </button>
          <button type="button" className="btn btn-outline" onClick={handleDownload}>
            <Download size={16} /> Download Receipt
          </button>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
