import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag, ArrowLeft } from 'lucide-react';
import { formatPrice } from '../data/products';
import { useProducts } from '../context/ProductsContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../utils/api';
import { addToCartWithToast, getAvailableStockForProduct } from '../utils/cartHelpers';
import Rating from '../components/Rating';
import QuantitySelector from '../components/QuantitySelector';
import WishlistButton from '../components/WishlistButton';
import ProductGrid from '../components/ProductGrid';

const COLOR_SWATCH = {
  Blue: '#1d4ed8',
  Black: '#111111',
  'Core Black': '#18181b',
  White: '#f8fafc',
  Red: '#ef4444',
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

function getInitialColor(product) {
  if (!product?.colors?.length) return 'Blue';
  return product.colors.includes('Blue') ? 'Blue' : product.colors[0];
}

/**
 * Product detail page with dynamic color-to-image switching, variant picker, and customer reviews.
 */
export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products, getProductById, refreshProducts } = useProducts();
  const product = getProductById(id);

  const { items: cartItems, addToCart, setDrawerOpen } = useCart();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState(product?.sizes?.[0] ?? 7);
  const [selectedColor, setSelectedColor] = useState(() => getInitialColor(product));
  const [quantity, setQuantity] = useState(1);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!product) return;
    const defaultColor = getInitialColor(product);
    setSelectedColor(defaultColor);
    const mappedSrc = product.colorImages?.[defaultColor];
    const mappedIdx = mappedSrc ? product.images.indexOf(mappedSrc) : 0;
    setSelectedImage(mappedIdx >= 0 ? mappedIdx : 0);
    setSelectedSize(product.sizes[0]);
    setQuantity(1);
  }, [product?.id]);

  if (!product) {
    return (
      <main className="page">
        <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
          <h1 className="section-title">Product Not Found</h1>
          <p className="section-sub">The sneaker you are looking for is unavailable.</p>
          <Link to="/shop" className="btn btn-primary">
            Back to Shop
          </Link>
        </div>
      </main>
    );
  }

  const activeImageSrc =
    product.colorImages?.[selectedColor] ||
    product.images[selectedImage] ||
    product.images[0];

  const isStudioJpg = /\.jpe?g(\?|$)/i.test(activeImageSrc);

  const handleSelectColor = (color) => {
    setSelectedColor(color);
    const mappedSrc = product.colorImages?.[color];
    if (mappedSrc) {
      const idx = product.images.indexOf(mappedSrc);
      if (idx >= 0) setSelectedImage(idx);
    }
  };

  const handleSelectThumbnail = (idx) => {
    setSelectedImage(idx);
    const thumbSrc = product.images[idx];
    if (product.colorImages && thumbSrc) {
      const matchingColor = Object.entries(product.colorImages).find(
        ([, url]) => url === thumbSrc
      )?.[0];
      if (matchingColor) setSelectedColor(matchingColor);
    }
  };

  const related = products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  const availableStock = getAvailableStockForProduct(cartItems, product.id, product.stock);

  const handleAdd = () => {
    const res = addToCartWithToast(addToCart, showToast, product, selectedSize, selectedColor, quantity);
    if (res?.ok) setDrawerOpen(true);
  };

  const handleBuyNow = () => {
    const res = addToCartWithToast(addToCart, showToast, product, selectedSize, selectedColor, quantity);
    const alreadyInCart = cartItems.some((i) => i.productId === product.id);
    if (res?.ok || (alreadyInCart && product.stock > 0)) {
      navigate('/checkout');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      await apiRequest(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        body: { rating: reviewRating, comment: reviewComment.trim() },
      });
      setReviewComment('');
      await refreshProducts();
      showToast('Review posted!');
    } catch (err) {
      showToast(err.message || 'Could not post review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const reviewsList = product.reviewsList || [];
  const hasReviewed = Boolean(user?.id && reviewsList.some((r) => r.userId === user.id));

  return (
    <main className="page">
      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <Link
          to="/shop"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontWeight: 600,
            marginBottom: '1.5rem',
            color: 'var(--gray-600)',
          }}
        >
          <ArrowLeft size={18} /> Back to Shop
        </Link>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '2.5rem',
            alignItems: 'start',
          }}
        >
          <div>
            <div
              className="premium-card"
              style={{
                background: 'radial-gradient(circle at center, #ffffff 0%, #eff2f6 85%)',
                borderRadius: 'var(--radius-xl)',
                overflow: 'hidden',
                aspectRatio: '1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                boxShadow: 'var(--shadow)',
              }}
            >
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeImageSrc}
                  src={activeImageSrc}
                  alt={`${product.name} — ${selectedColor}`}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: isStudioJpg ? 'cover' : 'contain',
                    padding: isStudioJpg ? 0 : '2rem',
                  }}
                />
              </AnimatePresence>
            </div>

            {product.images.length > 1 && (
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem', flexWrap: 'wrap' }}>
                {product.images.map((src, idx) => {
                  const isActive = activeImageSrc === src;
                  const thumbJpg = /\.jpe?g(\?|$)/i.test(src);
                  return (
                    <button
                      key={src + idx}
                      type="button"
                      onClick={() => handleSelectThumbnail(idx)}
                      style={{
                        width: 76,
                        height: 76,
                        borderRadius: 'var(--radius)',
                        border: isActive
                          ? '2px solid var(--black)'
                          : '2px solid var(--gray-200)',
                        background: 'var(--gray-100)',
                        overflow: 'hidden',
                        padding: thumbJpg ? 0 : 6,
                      }}
                    >
                      <img
                        src={src}
                        alt={`${product.name} view ${idx + 1}`}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: thumbJpg ? 'cover' : 'contain',
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="product-card__brand" style={{ fontSize: '0.85rem' }}>
                {product.brand} · {product.category}
              </span>
              <WishlistButton productId={product.id} />
            </div>

            <h1 className="section-title" style={{ margin: 0 }}>
              {product.name}
            </h1>

            <Rating value={product.rating} reviews={product.reviews} showValue />

            <div className="product-card__prices" style={{ alignItems: 'center' }}>
              <span style={{ fontSize: '1.75rem', fontWeight: 900 }}>
                {formatPrice(product.price)}
              </span>
              {product.oldPrice > product.price && (
                <>
                  <span className="product-card__old" style={{ fontSize: '1.1rem' }}>
                    {formatPrice(product.oldPrice)}
                  </span>
                  <span
                    style={{
                      background: 'var(--secondary)',
                      color: '#fff',
                      padding: '0.2rem 0.6rem',
                      borderRadius: 6,
                      fontSize: '0.8rem',
                      fontWeight: 700,
                    }}
                  >
                    -{product.discount}% OFF
                  </span>
                </>
              )}
            </div>

            <p style={{ color: 'var(--gray-600)', margin: 0 }}>{product.description}</p>

            <div>
              <p style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Select Size (UK)</p>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    style={{
                      minWidth: 48,
                      height: 44,
                      borderRadius: 'var(--radius)',
                      border:
                        selectedSize === s
                          ? '2px solid var(--black)'
                          : '2px solid var(--gray-200)',
                      background: selectedSize === s ? 'var(--black)' : '#fff',
                      color: selectedSize === s ? '#fff' : 'var(--black)',
                      fontWeight: 700,
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p style={{ fontWeight: 700, marginBottom: '0.5rem' }}>
                Color: <span>{selectedColor}</span>
              </p>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                {product.colors.map((c) => {
                  const active = selectedColor === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectColor(c)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        padding: '0.5rem 1rem',
                        borderRadius: 999,
                        border: active
                          ? '2px solid var(--black)'
                          : '2px solid var(--gray-200)',
                        background: active ? 'var(--black)' : '#fff',
                        color: active ? '#fff' : 'var(--black)',
                        fontWeight: 700,
                        transition: 'all var(--transition)',
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          background: COLOR_SWATCH[c] || '#6b7280',
                          border: active
                            ? '1.5px solid #fff'
                            : '1px solid rgba(0,0,0,0.2)',
                        }}
                      />
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
              <QuantitySelector value={quantity} onChange={setQuantity} max={Math.max(1, availableStock)} />
              <span style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                {product.stock > 0
                  ? availableStock < product.stock
                    ? `${product.stock} in stock (${availableStock} more available)`
                    : `${product.stock} in stock`
                  : 'Out of stock'}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1, minWidth: 180 }}
                onClick={handleAdd}
                disabled={product.stock === 0}
              >
                <ShoppingBag size={18} /> Add to Cart
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ flex: 1, minWidth: 160 }}
                onClick={handleBuyNow}
                disabled={product.stock === 0}
              >
                Buy Now
              </button>
            </div>
          </div>
        </div>

        <section style={{ marginTop: '4rem' }}>
          <h2 className="section-title">Customer Reviews</h2>
          <p className="section-sub">
            {product.rating.toFixed(1)} average rating across {product.reviews} reviews
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '2rem',
              alignItems: 'start',
            }}
          >
            <div style={{ display: 'grid', gap: '1rem' }}>
              {reviewsList.length === 0 ? (
                <p style={{ color: 'var(--gray-600)', margin: 0 }}>
                  No written reviews yet. Be the first to review this pair!
                </p>
              ) : (
                reviewsList.map((rev, idx) => (
                  <div
                    key={rev._id || idx}
                    className="premium-card"
                    style={{
                      padding: '1.15rem 1.25rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                        <span
                          aria-hidden="true"
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            background: 'var(--black)',
                            color: 'var(--accent)',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {(rev.userName || 'U')[0].toUpperCase()}
                        </span>
                        <strong>{rev.userName}</strong>
                      </div>
                      <Rating value={rev.rating} size={14} />
                    </div>
                    <p style={{ margin: 0, color: 'var(--gray-600)', fontSize: '0.92rem' }}>
                      {rev.comment}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="form-page" style={{ maxWidth: '100%', margin: 0 }}>
              <h3 style={{ marginTop: 0 }}>Write a Review</h3>
              {isAuthenticated ? (
                hasReviewed ? (
                  <p style={{ color: 'var(--gray-600)', fontSize: '0.92rem', margin: 0 }}>
                    You have already submitted a review for this pair. Thank you for your feedback!
                  </p>
                ) : (
                <form onSubmit={handleReviewSubmit}>
                  <label htmlFor="rev-rating">Rating</label>
                  <select
                    id="rev-rating"
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                  >
                    <option value={5}>5 ★ — Excellent</option>
                    <option value={4}>4 ★ — Great</option>
                    <option value={3}>3 ★ — Good</option>
                    <option value={2}>2 ★ — Fair</option>
                    <option value={1}>1 ★ — Poor</option>
                  </select>
                  <label htmlFor="rev-comment">Your Review</label>
                  <textarea
                    id="rev-comment"
                    rows={3}
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share your thoughts on fit, comfort, and style..."
                  />
                  <button type="submit" className="btn btn-primary" disabled={submittingReview}>
                    {submittingReview ? 'Posting...' : 'Submit Review'}
                  </button>
                </form>
                )
              ) : (
                <div>
                  <p style={{ color: 'var(--gray-600)', fontSize: '0.92rem' }}>
                    Please sign in to post a verified review.
                  </p>
                  <Link to="/login" className="btn btn-outline">
                    Sign In
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>

        {related.length > 0 && (
          <section style={{ marginTop: '4rem' }}>
            <h2 className="section-title">You May Also Like</h2>
            <ProductGrid
              products={related}
              onAddToCart={(p, size, color) => {
                addToCartWithToast(addToCart, showToast, p, size, color, 1);
              }}
            />
          </section>
        )}
      </div>
    </main>
  );
}
