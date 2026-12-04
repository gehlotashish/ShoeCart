import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import SearchBar from '../components/SearchBar';
import ProductGrid from '../components/ProductGrid';
import QuickViewModal from '../components/QuickViewModal';
import { useProducts } from '../context/ProductsContext';
import { searchProducts, sortProducts } from '../utils/filters';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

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
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '2rem',
          }}
        >
          <div>
            <h1 className="section-title">
              {query ? `Results for "${query}"` : 'Search Sneakers'}
            </h1>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              {results.length} {results.length === 1 ? 'item' : 'items'} found
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <SearchBar />
            <select
              aria-label="Sort search results"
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
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        <ProductGrid
          products={results}
          onQuickView={setQuickProduct}
          onAddToCart={(p, size, color) => {
            const chosenSize = size ?? p.sizes[0];
            const chosenColor = color ?? p.colors[0];
            addToCart(p, chosenSize, chosenColor, 1);
            showToast(`${p.name} (${chosenColor}, UK ${chosenSize}) added to cart`);
          }}
          emptyMessage={`No shoes matched "${query}". Try searching for Nike, Running, or Jordan.`}
        />
      </div>

      <QuickViewModal product={quickProduct} onClose={() => setQuickProduct(null)} />
    </main>
  );
}
