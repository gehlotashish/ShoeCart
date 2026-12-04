import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CATEGORIES } from '../data/products';
import { useProducts } from '../context/ProductsContext';
import { filterProducts, sortProducts } from '../utils/filters';
import ProductGrid from '../components/ProductGrid';
import QuickViewModal from '../components/QuickViewModal';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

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
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.5rem',
          }}
        >
          <div>
            <h1 className="section-title">{category} Shoes</h1>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              {items.length} {items.length === 1 ? 'style' : 'styles'} available
            </p>
          </div>

          <select
            aria-label="Sort category products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{
              padding: '0.6rem 1rem',
              borderRadius: 'var(--radius)',
              border: '2px solid var(--gray-200)',
              font: 'inherit',
              fontWeight: 600,
            }}
          >
            <option value="popular">Popular</option>
            <option value="newest">Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
          {CATEGORIES.map((cat) => {
            const active = cat.toLowerCase() === category.toLowerCase();
            return (
              <Link
                key={cat}
                to={`/category/${cat}`}
                className={active ? 'btn btn-primary' : 'btn btn-outline'}
                style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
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
            const chosenSize = size ?? p.sizes[0];
            const chosenColor = color ?? p.colors[0];
            addToCart(p, chosenSize, chosenColor, 1);
            showToast(`${p.name} (${chosenColor}, UK ${chosenSize}) added to cart`);
          }}
          emptyMessage={`No shoes found in ${category}.`}
        />
      </div>

      <QuickViewModal product={quickProduct} onClose={() => setQuickProduct(null)} />
    </main>
  );
}
