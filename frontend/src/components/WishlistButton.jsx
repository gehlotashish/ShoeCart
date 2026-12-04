import { Heart } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';

export default function WishlistButton({ productId, className = '' }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();
  const active = isWishlisted(productId);
  return (
    <button type="button" className={className} onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWishlist(productId); showToast(active ? 'Removed from wishlist' : 'Added to wishlist'); }}
      aria-label={active ? 'Remove from wishlist' : 'Add to wishlist'} aria-pressed={active}
      style={{ width: 40, height: 40, borderRadius: '50%', border: 'none', background: '#fff', boxShadow: 'var(--shadow)', color: active ? 'var(--secondary)' : 'var(--black)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Heart size={18} fill={active ? 'currentColor' : 'none'} />
    </button>
  );
}
