import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, ShoppingBag, Tag, X, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { useToast } from '../context/ToastContext';
import { getAvailableStockForProduct } from '../utils/cartHelpers';
import { formatPrice } from '../data/products';
import QuantitySelector from '../components/QuantitySelector';

const FREE_DELIVERY_MIN = 1999;

/**
 * Full-page shopping cart view with promo code support, quantity controls, and checkout CTA.
 */
export default function Cart() {
  const { getProductById } = useProducts();
  const {
    items,
    removeFromCart,
    updateQuantity,
    clearCart,
    subtotal,
    discount,
    promoCode,
    promoDiscount,
    deliveryCharge,
    total,
    applyPromo,
    clearPromo,
  } = useCart();
  const { showToast } = useToast();
  const [codeInput, setCodeInput] = useState(promoCode || '');

  const handleApplyPromo = (e) => {
    e.preventDefault();
    const res = applyPromo(codeInput);
    if (res.valid) {
      showToast(res.message);
    } else {
      showToast(res.message || 'Invalid promo code', 'error');
    }
  };

  if (!items.length) {
    return (
      <main className="page">
        <div className="container" style={{ padding: '5rem 0', textAlign: 'center' }}>
          <ShoppingBag size={48} style={{ margin: '0 auto 1rem', color: 'var(--gray-400)' }} />
          <h1 className="section-title">Your Cart is Empty</h1>
          <p className="section-sub">Looks like you haven&apos;t added any sneakers yet.</p>
          <Link to="/shop" className="btn btn-primary">
            Explore Sneakers <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  const progress = Math.min(100, (subtotal / FREE_DELIVERY_MIN) * 100);

  return (
    <main className="page">
      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.5rem',
          }}
        >
          <div>
            <span className="eyebrow-tag eyebrow-tag--dark" style={{ marginBottom: '0.5rem' }}>
              Bag Review
            </span>
            <h1 className="section-title" style={{ margin: 0 }}>
              Shopping Cart
            </h1>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={clearCart}>
            Clear Cart
          </button>
        </div>

        <div className="commerce-layout">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--gray-200)',
                borderRadius: 'var(--radius-lg)',
                padding: '0.95rem 1.2rem',
              }}
            >
              <p style={{ margin: '0 0 0.5rem', fontSize: '0.86rem', fontWeight: 600 }}>
                {subtotal >= FREE_DELIVERY_MIN
                  ? 'You unlocked FREE express delivery!'
                  : `Add ${formatPrice(FREE_DELIVERY_MIN - subtotal)} more for FREE express delivery`}
              </p>
              <div style={{ height: 7, background: 'var(--gray-200)', borderRadius: 999, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${progress}%`,
                    height: '100%',
                    background:
                      subtotal >= FREE_DELIVERY_MIN
                        ? 'linear-gradient(90deg, #16a34a, #22c55e)'
                        : 'linear-gradient(90deg, var(--secondary), #ff7847)',
                    transition: 'width 0.35s var(--ease-out)',
                  }}
                />
              </div>
            </div>

            {items.map((item) => {
              const liveProd = getProductById(item.productId);
              const maxQty = liveProd
                ? Math.max(1, getAvailableStockForProduct(items, item.productId, liveProd.stock, item.key))
                : 10;
              const isStudioJpg = /\.jpe?g(\?|$)/i.test(item.image || '');
              return (
                <div
                  key={item.key}
                  className="premium-card"
                  style={{
                    display: 'flex',
                    gap: '1.25rem',
                    padding: '1.15rem',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <Link
                    to={`/product/${item.productId}`}
                    style={{
                      width: 96,
                      height: 96,
                      background: 'var(--gray-100)',
                      border: '1px solid var(--gray-200)',
                      borderRadius: 'var(--radius)',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: isStudioJpg ? 0 : 8,
                      flexShrink: 0,
                    }}
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: isStudioJpg ? 'cover' : 'contain',
                      }}
                    />
                  </Link>

                  <div style={{ flex: 1, minWidth: 165 }}>
                    <span className="product-card__brand">{item.brand}</span>
                    <Link to={`/product/${item.productId}`}>
                      <h3 style={{ margin: '0.2rem 0', fontFamily: 'var(--font-display)' }}>{item.name}</h3>
                    </Link>
                    <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--gray-600)' }}>
                      UK {item.size} · {item.color}
                    </p>
                    <p style={{ margin: '0.35rem 0 0', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
                      {formatPrice(item.price)}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <QuantitySelector
                      value={item.quantity}
                      max={maxQty}
                      onChange={(q) => updateQuantity(item.key, q)}
                    />
                    <strong style={{ minWidth: 80, textAlign: 'right', fontFamily: 'var(--font-display)' }}>
                      {formatPrice(item.price * item.quantity)}
                    </strong>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      aria-label={`Remove ${item.name}`}
                      style={{ border: 'none', background: 'none', color: 'var(--secondary)', padding: 4 }}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="summary-card">
            <h2 style={{ marginTop: 0, fontFamily: 'var(--font-display)' }}>Order Summary</h2>

            <form onSubmit={handleApplyPromo} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              <input
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Promo code (e.g. SUMMER50)"
                aria-label="Promo code"
                style={{
                  flex: 1,
                  padding: '0.6rem 0.85rem',
                  borderRadius: 'var(--radius)',
                  border: '1.5px solid var(--gray-200)',
                  background: '#fff',
                  font: 'inherit',
                  fontSize: '0.88rem',
                }}
              />
              <button type="submit" className="btn btn-outline btn-sm">
                Apply
              </button>
            </form>

            {promoCode && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'var(--accent)',
                  padding: '0.45rem 0.75rem',
                  borderRadius: 'var(--radius)',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  marginBottom: '1rem',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Tag size={14} /> {promoCode} applied
                </span>
                <button
                  type="button"
                  onClick={() => {
                    clearPromo();
                    setCodeInput('');
                  }}
                  aria-label="Remove promo code"
                  style={{ border: 'none', background: 'none', padding: 2 }}
                >
                  <X size={14} />
                </button>
              </div>
            )}

            <div style={{ display: 'grid', gap: '0.75rem', fontSize: '0.95rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--gray-600)' }}>Subtotal</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>
              {discount > 0 && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    color: '#16a34a',
                    fontWeight: 600,
                  }}
                >
                  <span>MRP Savings</span>
                  <span>-{formatPrice(discount)}</span>
                </div>
              )}
              {promoDiscount > 0 && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    color: '#16a34a',
                    fontWeight: 700,
                  }}
                >
                  <span>Promo ({promoCode})</span>
                  <span>-{formatPrice(promoDiscount)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--gray-600)' }}>Delivery</span>
                <strong>{deliveryCharge ? formatPrice(deliveryCharge) : 'Free'}</strong>
              </div>
              {subtotal < 1999 && deliveryCharge > 0 && (
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--gray-600)' }}>
                  Add {formatPrice(1999 - subtotal)} more or use code <strong>FREESHIP</strong>.
                </p>
              )}
              <hr style={{ border: 'none', borderTop: '1px solid var(--gray-200)', margin: '0.25rem 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.18rem' }}>
                <strong>Total</strong>
                <strong style={{ fontFamily: 'var(--font-display)' }}>{formatPrice(total)}</strong>
              </div>
            </div>

            <Link to="/checkout" className="btn btn-primary" style={{ width: '100%', marginTop: '1.25rem' }}>
              Proceed to Checkout <ArrowRight size={16} />
            </Link>
            <Link to="/shop" className="btn btn-outline btn-sm" style={{ width: '100%', marginTop: '0.65rem' }}>
              Continue Shopping
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
