import { Heart } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';

export default function WishlistButton({ productId, className = '' }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();
  const active = isWishlisted(productId);
  return (
    <button
      type="button"
      className={className}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleWishlist(productId);
        showToast(active ? 'Removed from wishlist' : 'Added to wishlist');
      }}
      aria-label={active ? 'Remove from wishlist' : 'Add to wishlist'}
      aria-pressed={active}
      style={{
        width: 38,
        height: 38,
        borderRadius: '50%',
        border: '1px solid rgba(12, 13, 18, 0.08)',
        background: 'rgba(255, 255, 255, 0.95)',
        boxShadow: 'var(--shadow-xs)',
        color: active ? 'var(--secondary)' : 'var(--black)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'transform 0.15s ease, color 0.15s ease',
      }}
    >
      <Heart size={17} fill={active ? 'currentColor' : 'none'} />
    </button>
  );
}
