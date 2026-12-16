import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag, ChevronRight, ShieldCheck, Truck, RotateCcw, Star } from 'lucide-react';
import { formatPrice } from '../data/products';
import { useProducts } from '../context/ProductsContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../utils/api';
import { addToCartWithToast, getAvailableStockForProduct } from '../utils/cartHelpers';
import { COLOR_MAP } from '../components/ProductCard';
import Rating from '../components/Rating';
import QuantitySelector from '../components/QuantitySelector';
import WishlistButton from '../components/WishlistButton';
import ProductGrid from '../components/ProductGrid';
import QuickViewModal from '../components/QuickViewModal';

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
  const [quickProduct, setQuickProduct] = useState(null);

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
      <div className="container" style={{ paddingTop: '1.75rem', paddingBottom: '4rem' }}>
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <ChevronRight size={14} />
          <Link to="/shop">Shop</Link>
          <ChevronRight size={14} />
          <Link to={`/category/${product.category}`}>{product.category}</Link>
          <ChevronRight size={14} />
          <span className="breadcrumbs__current">{product.name}</span>
        </nav>

        <div className="pdp-layout">
          <div className="pdp-gallery">
            <div className="pdp-stage">
              <div className="product-card__badges">
                {product.stock <= 0 ? (
                  <span className="product-card__badge product-card__badge--oos">Out of Stock</span>
                ) : (
                  <>
                    {product.discount > 0 && (
                      <span className="product-card__badge">-{product.discount}% OFF</span>
                    )}
                    {product.newArrival && (
                      <span className="product-card__badge product-card__badge--new">New Drop</span>
                    )}
                  </>
                )}
              </div>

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
                      aria-label={`View image ${idx + 1}`}
                      style={{
                        width: 78,
                        height: 78,
                        borderRadius: 'var(--radius)',
                        border: isActive ? '2px solid var(--black)' : '1.5px solid var(--gray-200)',
                        boxShadow: isActive ? '0 0 0 2px rgba(12, 13, 18, 0.08)' : undefined,
                        background: 'var(--gray-100)',
                        overflow: 'hidden',
                        padding: thumbJpg ? 0 : 6,
                        transition: 'border-color var(--transition), transform var(--transition)',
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

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="product-card__brand" style={{ fontSize: '0.84rem' }}>
                {product.brand} · {product.category}
              </span>
              <WishlistButton productId={product.id} />
            </div>

            <h1 className="section-title" style={{ margin: 0 }}>
              {product.name}
            </h1>

            <Rating value={product.rating} reviews={product.reviews} showValue />

            <div className="product-card__prices" style={{ alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.9rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                {formatPrice(product.price)}
              </span>
              {product.oldPrice > product.price && (
                <>
                  <span className="product-card__old" style={{ fontSize: '1.1rem' }}>
                    {formatPrice(product.oldPrice)}
                  </span>
                  <span className="status-pill status-pill--cancelled">
                    Save {formatPrice(product.oldPrice - product.price)}
                  </span>
                </>
              )}
            </div>

            <p style={{ color: 'var(--gray-600)', margin: 0, lineHeight: 1.65 }}>{product.description}</p>

            <div>
              <p style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.55rem' }}>
                Colorway: <span style={{ color: 'var(--gray-600)' }}>{selectedColor}</span>
              </p>
              <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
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
                        border: active ? '2px solid var(--black)' : '1.5px solid var(--gray-200)',
                        background: active ? 'var(--black)' : '#fff',
                        color: active ? '#fff' : 'var(--black)',
                        fontWeight: 700,
                        fontSize: '0.88rem',
                        transition: 'all var(--transition)',
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          background: COLOR_MAP[c] || '#6b7280',
                          border: active ? '1.5px solid #fff' : '1px solid rgba(0,0,0,0.2)',
                        }}
                      />
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.55rem' }}>
                <p style={{ fontWeight: 700, fontSize: '0.9rem', margin: 0 }}>Select Size (UK)</p>
                <span style={{ fontSize: '0.78rem', color: 'var(--gray-600)' }}>True to size fit</span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    style={{
                      minWidth: 50,
                      height: 44,
                      borderRadius: 'var(--radius)',
                      border: selectedSize === s ? '2px solid var(--black)' : '1.5px solid var(--gray-200)',
                      background: selectedSize === s ? 'var(--black)' : '#fff',
                      color: selectedSize === s ? '#fff' : 'var(--black)',
                      fontWeight: 700,
                      transition: 'all var(--transition)',
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.25rem' }}>
              <QuantitySelector value={quantity} onChange={setQuantity} max={Math.max(1, availableStock)} />
              <span
                className={`status-pill ${
                  product.stock === 0
                    ? 'status-pill--cancelled'
                    : product.stock <= 5
                      ? 'status-pill--processing'
                      : 'status-pill--delivered'
                }`}
              >
                {product.stock > 0
                  ? availableStock < product.stock
                    ? `${product.stock} in stock (${availableStock} left to add)`
                    : `${product.stock} in stock`
                  : 'Out of stock'}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1.2, minWidth: 185 }}
                onClick={handleAdd}
                disabled={product.stock === 0}
              >
                <ShoppingBag size={18} /> Add to Cart
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ flex: 1, minWidth: 155 }}
                onClick={handleBuyNow}
                disabled={product.stock === 0}
              >
                Buy Now
              </button>
            </div>

            <div className="pdp-trust-grid">
              <div className="pdp-trust-item">
                <Truck size={16} color="var(--black)" />
                <strong>Free Express</strong>
                <span>Orders ₹1,999+</span>
              </div>
              <div className="pdp-trust-item">
                <RotateCcw size={16} color="var(--black)" />
                <strong>30-Day Returns</strong>
                <span>Easy size swaps</span>
              </div>
              <div className="pdp-trust-item">
                <ShieldCheck size={16} color="var(--black)" />
                <strong>100% Authentic</strong>
                <span>Verified source</span>
              </div>
            </div>
          </div>
        </div>

        <section style={{ marginTop: '4.5rem', paddingTop: '3rem', borderTop: '1px solid var(--gray-200)' }}>
          <h2 className="section-title">Customer Reviews</h2>
          <p className="section-sub">
            {product.rating.toFixed(1)} average rating across {product.reviews} reviews
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '2rem',
              alignItems: 'start',
            }}
          >
            <div style={{ display: 'grid', gap: '1rem' }}>
              {reviewsList.length === 0 ? (
                <div className="premium-card" style={{ padding: '1.5rem', background: 'var(--surface)' }}>
                  <p style={{ color: 'var(--gray-600)', margin: 0 }}>
                    No written reviews yet. Be the first to review this pair!
                  </p>
                </div>
              ) : (
                reviewsList.map((rev, idx) => (
                  <div
                    key={rev._id || idx}
                    className="premium-card"
                    style={{ padding: '1.25rem 1.35rem' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.55rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <span
                          aria-hidden="true"
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: '50%',
                            background: 'var(--black)',
                            color: 'var(--accent)',
                            fontSize: '0.76rem',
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
              <h3 style={{ marginTop: 0, fontFamily: 'var(--font-display)' }}>Write a Review</h3>
              {isAuthenticated ? (
                hasReviewed ? (
                  <p style={{ color: 'var(--gray-600)', fontSize: '0.92rem', margin: 0 }}>
                    You have already submitted a review for this pair. Thank you for your feedback!
                  </p>
                ) : (
                  <form onSubmit={handleReviewSubmit}>
                    <span style={{ display: 'block', fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.45rem' }}>
                      Your Rating
                    </span>
                    <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1rem' }} role="radiogroup" aria-label="Select rating">
                      {[1, 2, 3, 4, 5].map((starVal) => {
                        const active = starVal <= reviewRating;
                        return (
                          <button
                            key={starVal}
                            type="button"
                            onClick={() => setReviewRating(starVal)}
                            aria-label={`Rate ${starVal} out of 5`}
                            aria-pressed={reviewRating === starVal}
                            style={{
                              width: 38,
                              height: 38,
                              borderRadius: 10,
                              border: active ? '1.5px solid var(--star)' : '1.5px solid var(--gray-200)',
                              background: active ? 'rgba(245, 158, 11, 0.1)' : 'var(--gray-50)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Star
                              size={18}
                              fill={active ? 'var(--star)' : 'transparent'}
                              color={active ? 'var(--star)' : 'var(--gray-400)'}
                            />
                          </button>
                        );
                      })}
                    </div>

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
                  <Link to="/login" className="btn btn-outline btn-sm">
                    Sign In
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>

        {related.length > 0 && (
          <section style={{ marginTop: '4.5rem' }}>
            <div className="section-head">
              <div>
                <h2 className="section-title">You May Also Like</h2>
                <p className="section-sub" style={{ marginBottom: 0 }}>
                  More pairs from {product.category}
                </p>
              </div>
            </div>
            <ProductGrid
              products={related}
              onQuickView={setQuickProduct}
              onAddToCart={(p, size, color) => {
                addToCartWithToast(addToCart, showToast, p, size, color, 1);
              }}
            />
          </section>
        )}
      </div>

      <QuickViewModal product={quickProduct} onClose={() => setQuickProduct(null)} />
    </main>
  );
}
