import { motion } from 'framer-motion';
import ProductCard from './ProductCard';

export default function ProductGrid({ products, onQuickView, onAddToCart, emptyMessage }) {
  if (!products.length) {
    return (
      <div className="product-grid--empty">
        <p>{emptyMessage || 'No products found.'}</p>
      </div>
    );
  }

  return (
    <div className="product-grid">
      {products.map((product, idx) => (
        <motion.div
          key={product.id}
          style={{ display: 'flex' }}
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{
            duration: 0.4,
            delay: Math.min(idx % 4, 3) * 0.06,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <ProductCard
            product={product}
            onQuickView={onQuickView}
            onAddToCart={onAddToCart}
          />
        </motion.div>
      ))}
    </div>
  );
}
