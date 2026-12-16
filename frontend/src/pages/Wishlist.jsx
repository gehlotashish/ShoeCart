import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ArrowRight } from 'lucide-react';
import { useProducts } from '../context/ProductsContext';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { addToCartWithToast } from '../utils/cartHelpers';
import ProductGrid from '../components/ProductGrid';
import QuickViewModal from '../components/QuickViewModal';

/**
 * Wishlist page showing saved sneakers with quick view and quick add-to-cart action.
 */
export default function Wishlist() {
  const { products } = useProducts();
  const { ids } = useWishlist();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const [quickProduct, setQuickProduct] = useState(null);

  const saved = products.filter((p) => ids.includes(p.id));

  const handleAdd = (p, size, color) => {
    addToCartWithToast(addToCart, showToast, p, size, color, 1);
  };

  return (
    <main className="page">
      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <div style={{ marginBottom: '1.75rem' }}>
          <span className="eyebrow-tag eyebrow-tag--dark" style={{ marginBottom: '0.55rem' }}>
            Saved Rotation
          </span>
          <h1 className="section-title">My Wishlist</h1>
          <p className="section-sub" style={{ marginBottom: 0 }}>
            {saved.length} saved {saved.length === 1 ? 'pair' : 'pairs'}
          </p>
        </div>

        {saved.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 0' }}>
            <Heart size={48} style={{ margin: '0 auto 1rem', color: 'var(--gray-400)' }} />
            <p style={{ color: 'var(--gray-600)', marginBottom: '1.5rem' }}>
              Your wishlist is empty. Tap the heart icon on any shoe to save it here.
            </p>
            <Link to="/shop" className="btn btn-primary">
              Browse Sneakers <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <ProductGrid
            products={saved}
            onQuickView={setQuickProduct}
            onAddToCart={handleAdd}
          />
        )}
      </div>

      <QuickViewModal product={quickProduct} onClose={() => setQuickProduct(null)} />
    </main>
  );
}
