import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { getAvailableStockForProduct } from '../utils/cartHelpers';
import { formatPrice } from '../data/products';

const FREE_DELIVERY_MIN = 1999;

export default function CartDrawer() {
  const { getProductById } = useProducts();
  const {
    items,
    cartCount,
    drawerOpen,
    setDrawerOpen,
    removeFromCart,
    updateQuantity,
    subtotal,
    total,
    deliveryCharge,
  } = useCart();

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen, setDrawerOpen]);

  const progress = Math.min(100, (subtotal / FREE_DELIVERY_MIN) * 100);

  return (
    <div className={`cart-drawer ${drawerOpen ? 'open' : ''}`}>
      <div className="cart-drawer__overlay" onClick={() => setDrawerOpen(false)} />
      <aside
        className="cart-drawer__panel"
        role="dialog"
        aria-modal={drawerOpen || undefined}
        aria-label="Shopping Cart"
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: '1rem',
            borderBottom: '1px solid var(--gray-200)',
          }}
        >
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.28rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
            Your Cart ({cartCount})
          </h2>
          <button
            type="button"
            className="navbar__icon"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close cart"
          >
            <X size={18} />
          </button>
        </div>

        {items.length > 0 && (
          <div
            style={{
              background: 'var(--gray-50)',
              border: '1px solid var(--gray-200)',
              padding: '0.85rem',
              borderRadius: 'var(--radius)',
              marginTop: '0.85rem',
            }}
          >
            <p style={{ margin: '0 0 0.45rem', fontSize: '0.82rem', fontWeight: 600 }}>
              {subtotal >= FREE_DELIVERY_MIN
                ? 'You unlocked FREE express delivery!'
                : `Add ${formatPrice(FREE_DELIVERY_MIN - subtotal)} more for FREE delivery`}
            </p>
            <div
              style={{
                height: 6,
                background: 'var(--gray-200)',
                borderRadius: 999,
                overflow: 'hidden',
              }}
            >
              <motion.div
                initial={false}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  height: '100%',
                  background:
                    subtotal >= FREE_DELIVERY_MIN
                      ? 'linear-gradient(90deg, #16a34a, #22c55e)'
                      : 'linear-gradient(90deg, var(--secondary), #ff7847)',
                }}
              />
            </div>
          </div>
        )}

        {!items.length ? (
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              gap: '0.85rem',
              color: 'var(--gray-600)',
            }}
          >
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: '50%',
                background: 'var(--gray-100)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ShoppingBag size={30} color="var(--gray-400)" />
            </div>
            <p style={{ margin: 0, fontWeight: 700, color: 'var(--black)' }}>Your cart is empty</p>
            <p style={{ margin: 0, fontSize: '0.86rem', maxWidth: 240 }}>
              Add your favorite sneakers to unlock free express delivery above ₹1,999.
            </p>
            <Link
              to="/shop"
              className="btn btn-primary btn-sm"
              onClick={() => setDrawerOpen(false)}
            >
              Browse Sneakers <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: '0.5rem 0', flex: 1, overflow: 'auto' }}>
            <AnimatePresence initial={false}>
              {items.map((i) => {
                const liveProd = getProductById(i.productId);
                const maxQty = liveProd
                  ? Math.max(1, getAvailableStockForProduct(items, i.productId, liveProd.stock, i.key))
                  : Infinity;
                const atMax = i.quantity >= maxQty;
                const isStudioJpg = /\.jpe?g(\?|$)/i.test(i.image || '');
                return (
                  <motion.li
                    key={i.key}
                    layout
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 24, height: 0, paddingTop: 0, paddingBottom: 0 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      display: 'flex',
                      gap: 12,
                      padding: '14px 0',
                      borderBottom: '1px solid var(--gray-200)',
                      alignItems: 'center',
                    }}
                  >
                    <Link
                      to={`/product/${i.productId}`}
                      onClick={() => setDrawerOpen(false)}
                      style={{
                        width: 72,
                        height: 72,
                        borderRadius: 'var(--radius)',
                        background: 'var(--gray-100)',
                        border: '1px solid var(--gray-200)',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: isStudioJpg ? 0 : 6,
                        flexShrink: 0,
                      }}
                    >
                      <img
                        src={i.image}
                        alt={i.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: isStudioJpg ? 'cover' : 'contain',
                        }}
                      />
                    </Link>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong style={{ fontSize: 14, display: 'block', lineHeight: 1.3 }}>{i.name}</strong>
                      <p style={{ margin: '2px 0', fontSize: 12, color: 'var(--gray-600)' }}>
                        UK {i.size} · {i.color}
                      </p>
                      <p style={{ margin: '2px 0 0', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14.5 }}>
                        {formatPrice(i.price * i.quantity)}
                      </p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                        <button
                          type="button"
                          className="cart-drawer__qty-btn"
                          disabled={i.quantity <= 1}
                          onClick={() => updateQuantity(i.key, i.quantity - 1)}
                          aria-label="Decrease quantity"
                        >
                          <Minus size={13} />
                        </button>
                        <span style={{ minWidth: 18, textAlign: 'center', fontWeight: 700, fontSize: 13 }}>
                          {i.quantity}
                        </span>
                        <button
                          type="button"
                          className="cart-drawer__qty-btn"
                          disabled={atMax}
                          title={atMax ? 'Maximum available stock reached' : 'Increase quantity'}
                          onClick={() => updateQuantity(i.key, i.quantity + 1)}
                          aria-label="Increase quantity"
                        >
                          <Plus size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromCart(i.key)}
                          aria-label={`Remove ${i.name}`}
                          style={{
                            marginLeft: 'auto',
                            border: 'none',
                            background: 'none',
                            color: 'var(--secondary)',
                            padding: 4,
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}

        <div style={{ marginTop: 'auto', paddingTop: 14, borderTop: '1px solid var(--gray-200)' }}>
          <div style={{ display: 'grid', gap: 6, fontSize: 14, marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--gray-600)' }}>Subtotal</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--gray-600)' }}>Delivery</span>
              <span>{deliveryCharge ? formatPrice(deliveryCharge) : 'Free'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16 }}>
              <strong>Total</strong>
              <strong style={{ fontFamily: 'var(--font-display)' }}>{formatPrice(total)}</strong>
            </div>
          </div>
          <div style={{ display: 'grid', gap: 8 }}>
            <Link
              to="/checkout"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => setDrawerOpen(false)}
            >
              Checkout <ArrowRight size={16} />
            </Link>
            <Link
              to="/cart"
              className="btn btn-outline btn-sm"
              style={{ width: '100%' }}
              onClick={() => setDrawerOpen(false)}
            >
              View Full Cart
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
