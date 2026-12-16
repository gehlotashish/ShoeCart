import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SearchBar from '../components/SearchBar';
import ProductGrid from '../components/ProductGrid';
import QuickViewModal from '../components/QuickViewModal';
import { useProducts } from '../context/ProductsContext';
import { searchProducts, sortProducts } from '../utils/filters';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { addToCartWithToast } from '../utils/cartHelpers';

const SUGGESTIONS = ['Nike', 'Jordan', 'Running', 'Basketball', 'Adidas'];

/**
 * Search results page matching query string `?q=` against product name, brand, and category.
 */
export default function SearchResults() {
  const { products } = useProducts();
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [sortBy, setSortBy] = useState('popular');
  const [quickProduct, setQuickProduct] = useState(null);

  const { addToCart } = useCart();
  const { showToast } = useToast();

  const results = useMemo(() => {
    const matched = searchProducts(products, query);
    return sortProducts(matched, sortBy);
  }, [products, query, sortBy]);

  return (
    <main className="page">
      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: '1.25rem',
            paddingBottom: '1.25rem',
            marginBottom: '1.75rem',
            borderBottom: '1px solid var(--gray-200)',
          }}
        >
          <div>
            <span className="eyebrow-tag eyebrow-tag--dark" style={{ marginBottom: '0.6rem' }}>
              Catalog Search
            </span>
            <h1 className="section-title">
              {query ? `Results for "${query}"` : 'Search Sneakers'}
            </h1>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              {results.length} {results.length === 1 ? 'item' : 'items'} found
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <SearchBar key={query} initialValue={query} />
            <select
              aria-label="Sort search results"
              className="custom-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="popular">Sort: Popular</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        {results.length === 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--gray-600)' }}>
              Try searching:
            </span>
            {SUGGESTIONS.map((s) => (
              <Link
                key={s}
                to={`/search?q=${encodeURIComponent(s)}`}
                className="filter-chip"
              >
                {s}
              </Link>
            ))}
          </div>
        )}

        <ProductGrid
          products={results}
          onQuickView={setQuickProduct}
          onAddToCart={(p, size, color) => {
            addToCartWithToast(addToCart, showToast, p, size, color, 1);
          }}
          emptyMessage={`No shoes matched "${query}". Try searching for Nike, Running, or Jordan.`}
        />
      </div>

      <QuickViewModal product={quickProduct} onClose={() => setQuickProduct(null)} />
    </main>
  );
}
