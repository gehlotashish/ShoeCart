import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Layers } from 'lucide-react';
import { CATEGORIES } from '../data/products';
import { useProducts } from '../context/ProductsContext';
import { filterProducts, sortProducts } from '../utils/filters';
import ProductGrid from '../components/ProductGrid';
import QuickViewModal from '../components/QuickViewModal';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { addToCartWithToast } from '../utils/cartHelpers';

/**
 * Category listing page for `/category/:category`.
 */
export default function CategoryPage() {
  const { products } = useProducts();
  const { category = '' } = useParams();
  const [sortBy, setSortBy] = useState('popular');
  const [quickProduct, setQuickProduct] = useState(null);

  const { addToCart } = useCart();
  const { showToast } = useToast();

  const items = useMemo(() => {
    const filtered = filterProducts(products, { category });
    return sortProducts(filtered, sortBy);
  }, [products, category, sortBy]);

  return (
    <main className="page">
      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <motion.section
          className="page-hero page-hero--compact"
          style={{ marginBottom: '1.75rem' }}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1.25rem' }}>
            <div>
              <span className="page-hero__eyebrow">
                <Layers size={13} /> Category Collection
              </span>
              <h1 className="section-title" style={{ color: '#fff' }}>
                {category} Shoes
              </h1>
              <p className="page-hero__desc">
                Explore {items.length} curated {category.toLowerCase()}{' '}
                {items.length === 1 ? 'silhouette' : 'silhouettes'} ready for delivery.
              </p>
            </div>
            <select
              aria-label="Sort category products"
              className="custom-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="popular">Sort: Popular</option>
              <option value="newest">Sort: Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </motion.section>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
          {CATEGORIES.map((cat) => {
            const active = cat.toLowerCase() === category.toLowerCase();
            return (
              <Link
                key={cat}
                to={`/category/${cat}`}
                className={active ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm'}
              >
                {cat}
              </Link>
            );
          })}
        </div>

        <ProductGrid
          products={items}
          onQuickView={setQuickProduct}
          onAddToCart={(p, size, color) => {
            addToCartWithToast(addToCart, showToast, p, size, color, 1);
          }}
          emptyMessage={`No shoes found in ${category}.`}
        />
      </div>

      <QuickViewModal product={quickProduct} onClose={() => setQuickProduct(null)} />
    </main>
  );
}
