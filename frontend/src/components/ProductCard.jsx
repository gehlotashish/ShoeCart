import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingBag, Eye } from 'lucide-react';
import { formatPrice } from '../data/products';
import Rating from './Rating';
import WishlistButton from './WishlistButton';

const COLOR_MAP = {
  Black: '#111111',
  'Core Black': '#18181b',
  White: '#f8fafc',
  Red: '#ef4444',
  Blue: '#2563eb',
  Navy: '#1e3a8a',
  Grey: '#9ca3af',
  Green: '#16a34a',
  Lime: '#84cc16',
  Neon: '#e5ff00',
  Volt: '#d9f99d',
  Pink: '#ec4899',
  Orange: '#f97316',
  Gold: '#eab308',
};

export default function ProductCard({ product, onQuickView, onAddToCart }) {
  const [imgError, setImgError] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0] ?? 8);
  const [selectedColor, setSelectedColor] = useState(() =>
    product.colors?.includes('Blue') ? 'Blue' : product.colors?.[0] ?? 'Black'
  );

  const mappedSrc = product.colorImages?.[selectedColor];
  const previewSrc =
    mappedSrc ||
    (hovered && product.images.length > 1 ? product.images[1] : product.images[0]);

  const isStudioJpg = /\.jpe?g(\?|$)/i.test(previewSrc || '');
  const outOfStock = Number(product.stock) <= 0;

  return (
    <motion.article
      className="product-card"
      whileHover={{ y: -5 }}
      transition={{ duration: 0.22 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Link to={`/product/${product.id}`} className="product-card__image-wrap">
        {outOfStock ? (
          <span
            className="product-card__badge"
            style={{ background: 'var(--gray-800)', color: '#fff' }}
          >
            Out of Stock
          </span>
        ) : (
          product.discount > 0 && (
            <span className="product-card__badge">-{product.discount}%</span>
          )
        )}
        <div className="product-card__actions">
          <WishlistButton productId={product.id} />
          {onQuickView && (
            <button
              type="button"
              className="product-card__quick"
              onClick={(e) => {
                e.preventDefault();
                onQuickView(product);
              }}
              aria-label="Quick view"
            >
              <Eye size={17} />
            </button>
          )}
        </div>
        <motion.img
          key={previewSrc}
          src={imgError ? '/images/gel-nimbus-blue.jpg' : previewSrc}
          alt={`${product.name} — ${selectedColor}`}
          loading="lazy"
          className="product-card__image"
          style={isStudioJpg && !imgError ? { objectFit: 'cover', padding: 0 } : undefined}
          initial={{ opacity: 0.72 }}
          animate={{ opacity: 1 }}
          whileHover={{ scale: 1.07 }}
          transition={{ duration: 0.25 }}
          onError={() => setImgError(true)}
        />
      </Link>

      <div className="product-card__body">
        <div className="product-card__meta">
          <span className="product-card__brand">{product.brand}</span>
          {product.colors?.length > 0 && (
            <div className="product-card__swatches" aria-label={`Available colors (selected: ${selectedColor})`}>
              {product.colors.map((c) => {
                const active = selectedColor === c;
                return (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Select ${c} color`}
                    title={c}
                    onClick={() => {
                      setImgError(false);
                      setSelectedColor(c);
                    }}
                    className="product-card__swatch"
                    style={{
                      padding: 0,
                      background: COLOR_MAP[c] || '#6b7280',
                      width: active ? 13 : 11,
                      height: active ? 13 : 11,
                      border: active ? '2px solid var(--black)' : '1px solid rgba(0,0,0,0.2)',
                      boxShadow: active ? '0 0 0 1px #fff inset' : undefined,
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>

        <Link to={`/product/${product.id}`}>
          <h3 className="product-card__name">{product.name}</h3>
        </Link>

        <Rating value={product.rating} reviews={product.reviews} size={14} />

        <div className="product-card__prices">
          <span className="product-card__price">{formatPrice(product.price)}</span>
          {product.oldPrice > product.price && (
            <span className="product-card__old">{formatPrice(product.oldPrice)}</span>
          )}
        </div>

        {product.sizes?.length > 0 && (
          <div className="product-card__sizes" aria-label="Quick size select">
            {product.sizes.slice(0, 5).map((s) => (
              <button
                key={s}
                type="button"
                className={`product-card__size-pill ${selectedSize === s ? 'active' : ''}`}
                onClick={() => setSelectedSize(s)}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <motion.button
          type="button"
          className="btn btn-primary product-card__add"
          disabled={outOfStock}
          onClick={() => onAddToCart?.(product, selectedSize, selectedColor)}
          whileTap={outOfStock ? undefined : { scale: 0.98 }}
          style={outOfStock ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
        >
          <ShoppingBag size={15} />
          {outOfStock ? 'Out of Stock' : `Add UK ${selectedSize}`}
        </motion.button>
      </div>
    </motion.article>
  );
}
