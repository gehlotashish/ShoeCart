import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ShoppingBag } from 'lucide-react';
import { formatPrice } from '../data/products';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { addToCartWithToast } from '../utils/cartHelpers';
import { COLOR_MAP } from './ProductCard';
import Rating from './Rating';

/**
 * Modal dialog displaying a quick summary and variant picker for a product.
 */
export default function QuickViewModal({ product, onClose }) {
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const [size, setSize] = useState(product?.sizes?.[0] ?? 8);
  const [color, setColor] = useState(product?.colors?.[0] ?? 'Black');

  useEffect(() => {
    if (!product) return;
    setSize(product.sizes[0]);
    setColor(product.colors.includes('Blue') ? 'Blue' : product.colors[0]);
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  const activeImage = product ? product.colorImages?.[color] || product.images[0] : '';
  const isStudioJpg = /\.jpe?g(\?|$)/i.test(activeImage || '');
  const outOfStock = product ? Number(product.stock) <= 0 : false;

  const handleAdd = () => {
    if (!product) return;
    const res = addToCartWithToast(addToCart, showToast, product, size, color, 1);
    if (res?.ok) onClose();
  };

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2500,
            background: 'rgba(12, 13, 18, 0.58)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <motion.div
            className="modal-card-scroll"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: '#fff',
              borderRadius: 'var(--radius-xl)',
              maxWidth: 780,
              width: '100%',
              padding: '1.85rem',
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '1.75rem',
              boxShadow: 'var(--shadow-hover)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
            }}
          >
            <button
              type="button"
              className="navbar__icon"
              onClick={onClose}
              aria-label="Close quick view"
              style={{ position: 'absolute', top: 14, right: 14, zIndex: 2 }}
            >
              <X size={18} />
            </button>

            <div
              style={{
                position: 'relative',
                background: 'radial-gradient(circle at center, #ffffff 0%, #eff2f6 85%)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                aspectRatio: '1',
                padding: isStudioJpg ? 0 : '1.5rem',
                border: '1px solid var(--gray-200)',
              }}
            >
              {product.discount > 0 && !outOfStock && (
                <span
                  className="product-card__badge"
                  style={{ position: 'absolute', top: 12, left: 12, zIndex: 2 }}
                >
                  -{product.discount}%
                </span>
              )}
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeImage}
                  src={activeImage}
                  alt={`${product.name} — ${color}`}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: isStudioJpg ? 'cover' : 'contain',
                  }}
                />
              </AnimatePresence>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.78rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', paddingRight: '2.25rem' }}>
                <span className="product-card__brand">{product.brand} · {product.category}</span>
                {product.stock > 0 && product.stock <= 5 && (
                  <span className="status-pill status-pill--processing">Only {product.stock} left</span>
                )}
              </div>

              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', letterSpacing: '-0.025em' }}>
                {product.name}
              </h2>

              <Rating value={product.rating} reviews={product.reviews} showValue />

              <div className="product-card__prices">
                <span className="product-card__price" style={{ fontSize: '1.38rem' }}>
                  {formatPrice(product.price)}
                </span>
                {product.oldPrice > product.price && (
                  <span className="product-card__old">{formatPrice(product.oldPrice)}</span>
                )}
              </div>

              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--gray-600)' }}>
                {product.description}
              </p>

              <div>
                <p style={{ margin: '0 0 0.4rem', fontWeight: 700, fontSize: '0.84rem' }}>Size (UK)</p>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {product.sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSize(s)}
                      style={{
                        minWidth: 40,
                        padding: '0.38rem 0.72rem',
                        borderRadius: 9,
                        border: size === s ? '2px solid var(--black)' : '1.5px solid var(--gray-200)',
                        background: size === s ? 'var(--black)' : '#fff',
                        color: size === s ? '#fff' : 'var(--black)',
                        fontWeight: 700,
                        fontSize: '0.84rem',
                        transition: 'all var(--transition)',
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p style={{ margin: '0 0 0.4rem', fontWeight: 700, fontSize: '0.84rem' }}>
                  Colorway: <span style={{ fontWeight: 700 }}>{color}</span>
                </p>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  {product.colors.map((c) => {
                    const active = color === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setColor(c)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          padding: '0.38rem 0.78rem',
                          borderRadius: 999,
                          border: active ? '2px solid var(--black)' : '1.5px solid var(--gray-200)',
                          background: active ? 'var(--black)' : '#fff',
                          color: active ? '#fff' : 'var(--black)',
                          fontWeight: 700,
                          fontSize: '0.83rem',
                          transition: 'all var(--transition)',
                        }}
                      >
                        <span
                          aria-hidden="true"
                          style={{
                            width: 11,
                            height: 11,
                            borderRadius: '50%',
                            background: COLOR_MAP[c] || '#6b7280',
                            border: active ? '1.5px solid #fff' : '1px solid rgba(0,0,0,0.22)',
                          }}
                        />
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: 'auto', paddingTop: '0.65rem' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={outOfStock}
                  onClick={handleAdd}
                >
                  <ShoppingBag size={16} /> {outOfStock ? 'Out of Stock' : 'Add to Cart'}
                </button>
                <Link to={`/product/${product.id}`} className="btn btn-outline" onClick={onClose}>
                  Full Details
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
