import { motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';

export default function WishlistButton({ productId, className = '' }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();
  const active = isWishlisted(productId);
  return (
    <motion.button
      type="button"
      className={className}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.86 }}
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
        background: 'rgba(255, 255, 255, 0.92)',
        backdropFilter: 'blur(8px)',
        boxShadow: 'var(--shadow-xs)',
        color: active ? 'var(--secondary)' : 'var(--black)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <motion.span
        key={active ? 'filled' : 'empty'}
        initial={{ scale: 0.7 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 480, damping: 20 }}
        style={{ display: 'inline-flex' }}
      >
        <Heart size={17} fill={active ? 'currentColor' : 'none'} />
      </motion.span>
    </motion.button>
  );
}
