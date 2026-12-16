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
        border: active ? '1px solid rgba(255, 77, 48, 0.32)' : '1px solid rgba(12, 13, 18, 0.08)',
        background: active ? 'rgba(255, 241, 238, 0.96)' : 'rgba(255, 255, 255, 0.92)',
        backdropFilter: 'blur(8px)',
        boxShadow: 'var(--shadow-xs)',
        color: active ? 'var(--secondary)' : 'var(--black)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'transform var(--transition), color var(--transition), background-color var(--transition)',
      }}
    >
      <Heart size={17} fill={active ? 'currentColor' : 'none'} />
    </button>
  );
}
