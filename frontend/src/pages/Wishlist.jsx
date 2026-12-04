import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useProducts } from '../context/ProductsContext';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import ProductGrid from '../components/ProductGrid';

/**
 * Wishlist page showing saved sneakers with quick add-to-cart action.
 */
export default function Wishlist() {
  const { products } = useProducts();
  const { ids } = useWishlist();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const saved = products.filter((p) => ids.includes(p.id));

  const handleAdd = (p, size, color) => {
    const chosenSize = size ?? p.sizes[0];
    const chosenColor = color ?? p.colors[0];
    addToCart(p, chosenSize, chosenColor, 1);
    showToast(`${p.name} (${chosenColor}, UK ${chosenSize}) added to cart`);
  };

  return (
    <main className="page">
      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <h1 className="section-title">My Wishlist</h1>
        <p className="section-sub">
          {saved.length} saved {saved.length === 1 ? 'item' : 'items'}
        </p>

        {saved.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 0' }}>
            <Heart size={48} style={{ margin: '0 auto 1rem', color: 'var(--gray-400)' }} />
            <p style={{ color: 'var(--gray-600)', marginBottom: '1.5rem' }}>
              Your wishlist is empty. Tap the heart icon on any shoe to save it here.
            </p>
            <Link to="/shop" className="btn btn-primary">
              Browse Sneakers
            </Link>
          </div>
        ) : (
          <ProductGrid products={saved} onAddToCart={handleAdd} />
        )}
      </div>
    </main>
  );
}
