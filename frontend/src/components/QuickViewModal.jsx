import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, ShoppingBag } from 'lucide-react';
import { formatPrice } from '../data/products';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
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

  if (!product) return null;

  const activeImage = product.colorImages?.[color] || product.images[0];
  const isStudioJpg = /\.jpe?g(\?|$)/i.test(activeImage || '');

  const handleAdd = () => {
    addToCart(product, size, color, 1);
    showToast(`${product.name} added to cart`);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2500,
        background: 'rgba(0,0,0,0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#fff',
          borderRadius: 'var(--radius-lg)',
          maxWidth: 720,
          width: '100%',
          padding: '1.75rem',
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1.5rem',
          boxShadow: 'var(--shadow-hover)',
        }}
      >
        <button
          type="button"
          className="navbar__icon"
          onClick={onClose}
          aria-label="Close quick view"
          style={{ position: 'absolute', top: 14, right: 14 }}
        >
          <X size={18} />
        </button>

        <div
          style={{
            background: 'var(--gray-100)',
            borderRadius: 'var(--radius)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            padding: isStudioJpg ? 0 : '1.5rem',
          }}
        >
          <img
            key={activeImage}
            src={activeImage}
            alt={`${product.name} — ${color}`}
            style={{
              width: '100%',
              height: '100%',
              maxHeight: 280,
              objectFit: isStudioJpg ? 'cover' : 'contain',
              transition: 'opacity 0.2s ease',
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <span className="product-card__brand">{product.brand}</span>
          <h2 style={{ margin: 0 }}>{product.name}</h2>
          <Rating value={product.rating} reviews={product.reviews} showValue />
          <div className="product-card__prices">
            <span className="product-card__price" style={{ fontSize: '1.25rem' }}>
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
            <p style={{ margin: '0 0 0.4rem', fontWeight: 600, fontSize: '0.85rem' }}>Size</p>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {product.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  style={{
                    padding: '0.35rem 0.7rem',
                    borderRadius: 8,
                    border: size === s ? '2px solid var(--black)' : '1px solid var(--gray-200)',
                    background: size === s ? 'var(--black)' : '#fff',
                    color: size === s ? '#fff' : 'var(--black)',
                    fontWeight: 600,
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p style={{ margin: '0 0 0.4rem', fontWeight: 600, fontSize: '0.85rem' }}>
              Color: <span style={{ fontWeight: 700 }}>{color}</span>
            </p>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {product.colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={color === c}
                  onClick={() => setColor(c)}
                  style={{
                    padding: '0.35rem 0.7rem',
                    borderRadius: 8,
                    border: color === c ? '2px solid var(--black)' : '1px solid var(--gray-200)',
                    background: color === c ? 'var(--accent)' : '#fff',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: 'auto', paddingTop: '0.5rem' }}>
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleAdd}>
              <ShoppingBag size={16} /> Add to Cart
            </button>
            <Link to={`/product/${product.id}`} className="btn btn-outline" onClick={onClose}>
              Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
