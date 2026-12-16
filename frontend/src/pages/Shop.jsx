import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import FilterSidebar from '../components/FilterSidebar';
import ProductGrid from '../components/ProductGrid';
import QuickViewModal from '../components/QuickViewModal';
import { useProducts } from '../context/ProductsContext';
import { filterProducts, sortProducts } from '../utils/filters';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { addToCartWithToast } from '../utils/cartHelpers';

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
 * Main catalog page with URL-synced filters, active filter chips, sorting, and quick view.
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

  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.category) {
      chips.push({
        key: 'category',
        label: `Category: ${filters.category}`,
        clear: () => updateFilters({ ...filters, category: '' }),
      });
    }
    for (const b of filters.brand || []) {
      chips.push({
        key: `brand-${b}`,
        label: b,
        clear: () => updateFilters({ ...filters, brand: filters.brand.filter((x) => x !== b) }),
      });
    }
    if (filters.minPrice) {
      chips.push({
        key: 'minPrice',
        label: `Min ₹${filters.minPrice}`,
        clear: () => updateFilters({ ...filters, minPrice: '' }),
      });
    }
    if (filters.maxPrice) {
      chips.push({
        key: 'maxPrice',
        label: `Max ₹${filters.maxPrice}`,
        clear: () => updateFilters({ ...filters, maxPrice: '' }),
      });
    }
    if (filters.minRating) {
      chips.push({
        key: 'minRating',
        label: `${filters.minRating}★+`,
        clear: () => updateFilters({ ...filters, minRating: '' }),
      });
    }
    if (filters.size) {
      chips.push({
        key: 'size',
        label: `UK ${filters.size}`,
        clear: () => updateFilters({ ...filters, size: '' }),
      });
    }
    if (filters.color) {
      chips.push({
        key: 'color',
        label: `Color: ${filters.color}`,
        clear: () => updateFilters({ ...filters, color: '' }),
      });
    }
    return chips;
  }, [filters, sortBy, isNewOnly]);

  const handleClear = () => {
    setSearchParams({}, { replace: true });
  };

  const handleAdd = (p, size, color) => {
    addToCartWithToast(addToCart, showToast, p, size, color, 1);
  };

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
            paddingBottom: '1.25rem',
            marginBottom: '1rem',
            borderBottom: '1px solid var(--gray-200)',
          }}
        >
          <div>
            <span className="eyebrow-tag eyebrow-tag--dark" style={{ marginBottom: '0.65rem' }}>
              {isNewOnly ? '2026 Season' : 'Full Lineup'}
            </span>
            <h1 className="section-title">{isNewOnly ? 'New Arrivals' : 'Shop All Sneakers'}</h1>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              Showing {list.length} {list.length === 1 ? 'pair' : 'pairs'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm shop-mobile-toggle"
              onClick={() => setFiltersOpen((o) => !o)}
              style={{ marginBottom: 0 }}
            >
              <SlidersHorizontal size={15} />
              {filtersOpen
                ? 'Hide Filters'
                : `Filters${activeChips.length ? ` (${activeChips.length})` : ''}`}
            </button>
            {isNewOnly && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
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
              className="custom-select"
              value={sortBy}
              onChange={(e) => updateSort(e.target.value)}
            >
              <option value="popular">Sort: Most Popular</option>
              <option value="newest">Sort: Newest</option>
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
            {activeChips.length > 0 && (
              <div className="filter-chips" aria-label="Active filters">
                {activeChips.map((chip) => (
                  <button key={chip.key} type="button" className="filter-chip" onClick={chip.clear}>
                    <span>{chip.label}</span>
                    <X size={13} />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleClear}
                  style={{
                    border: 'none',
                    background: 'none',
                    color: 'var(--secondary)',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    padding: '0.2rem 0.4rem',
                  }}
                >
                  Clear all
                </button>
              </div>
            )}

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
