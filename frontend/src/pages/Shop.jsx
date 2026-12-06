import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import FilterSidebar from '../components/FilterSidebar';
import ProductGrid from '../components/ProductGrid';
import QuickViewModal from '../components/QuickViewModal';
import { useProducts } from '../context/ProductsContext';
import { filterProducts, sortProducts } from '../utils/filters';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { addToCartWithToast } from '../utils/cartHelpers';

const INITIAL_FILTERS = {
  category: '',
  brand: [],
  minPrice: '',
  maxPrice: '',
  minRating: '',
  size: '',
  color: '',
};

function parseFiltersFromParams(searchParams) {
  const brandRaw = searchParams.get('brand') || '';
  return {
    category: searchParams.get('category') || '',
    brand: brandRaw ? brandRaw.split(',').map((b) => b.trim()).filter(Boolean) : [],
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    minRating: searchParams.get('minRating') || '',
    size: searchParams.get('size') || '',
    color: searchParams.get('color') || '',
  };
}

function buildSearchParams(filters, sortBy, isNewOnly) {
  const next = new URLSearchParams();
  if (isNewOnly) next.set('new', 'true');
  if (filters.category) next.set('category', filters.category);
  if (filters.brand?.length) next.set('brand', filters.brand.join(','));
  if (filters.minPrice) next.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice) next.set('maxPrice', String(filters.maxPrice));
  if (filters.minRating) next.set('minRating', String(filters.minRating));
  if (filters.size) next.set('size', String(filters.size));
  if (filters.color) next.set('color', filters.color);
  const defaultSort = isNewOnly ? 'newest' : 'popular';
  if (sortBy && sortBy !== defaultSort) next.set('sort', sortBy);
  return next;
}

/**
 * Main catalog page with URL-synced filters, sorting, and quick view.
 */
export default function Shop() {
  const { products } = useProducts();
  const [searchParams, setSearchParams] = useSearchParams();
  const isNewOnly = searchParams.get('new') === 'true';
  const filters = useMemo(() => parseFiltersFromParams(searchParams), [searchParams]);
  const sortBy = searchParams.get('sort') || (isNewOnly ? 'newest' : 'popular');

  const [quickProduct, setQuickProduct] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { addToCart } = useCart();
  const { showToast } = useToast();

  const updateFilters = (nextFilters) => {
    setSearchParams(buildSearchParams(nextFilters, sortBy, isNewOnly), { replace: true });
  };

  const updateSort = (nextSort) => {
    setSearchParams(buildSearchParams(filters, nextSort, isNewOnly), { replace: true });
  };

  const list = useMemo(() => {
    const base = isNewOnly ? products.filter((p) => p.newArrival) : products;
    const filtered = filterProducts(base, filters);
    return sortProducts(filtered, sortBy);
  }, [products, filters, sortBy, isNewOnly]);

  const activeFilterCount =
    (filters.category ? 1 : 0) +
    (filters.brand?.length || 0) +
    (filters.minPrice ? 1 : 0) +
    (filters.maxPrice ? 1 : 0) +
    (filters.minRating ? 1 : 0) +
    (filters.size ? 1 : 0) +
    (filters.color ? 1 : 0);

  const handleClear = () => {
    setSearchParams({}, { replace: true });
  };

  const handleAdd = (p, size, color) => {
    addToCartWithToast(addToCart, showToast, p, size, color, 1);
  };

  return (
    <main className="page">
      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '3rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1rem',
          }}
        >
          <div>
            <h1 className="section-title">{isNewOnly ? 'New Arrivals' : 'Shop All Sneakers'}</h1>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              Showing {list.length} {list.length === 1 ? 'product' : 'products'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline shop-mobile-toggle"
              onClick={() => setFiltersOpen((o) => !o)}
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', marginBottom: 0 }}
            >
              <SlidersHorizontal size={15} />
              {filtersOpen ? 'Hide Filters' : `Filters${activeFilterCount ? ` (${activeFilterCount})` : ''}`}
            </button>
            {isNewOnly && (
              <button
                type="button"
                className="btn btn-outline"
                style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                onClick={() => setSearchParams(buildSearchParams(filters, sortBy, false), { replace: true })}
              >
                Show All
              </button>
            )}
            <label htmlFor="shop-sort" className="sr-only">
              Sort products
            </label>
            <select
              id="shop-sort"
              value={sortBy}
              onChange={(e) => updateSort(e.target.value)}
              style={{
                padding: '0.55rem 1rem',
                borderRadius: 'var(--radius)',
                border: '2px solid var(--gray-200)',
                font: 'inherit',
                fontWeight: 600,
              }}
            >
              <option value="popular">Most Popular</option>
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>

        <div className="shop-layout">
          <FilterSidebar
            filters={filters}
            onChange={updateFilters}
            onClear={handleClear}
            className={filtersOpen ? 'is-open' : ''}
          />
          <div>
            <ProductGrid
              products={list}
              onQuickView={setQuickProduct}
              onAddToCart={handleAdd}
              emptyMessage="No sneakers match your selected filters."
            />
          </div>
        </div>
      </div>

      <QuickViewModal product={quickProduct} onClose={() => setQuickProduct(null)} />
    </main>
  );
}
