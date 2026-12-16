import { BRANDS, CATEGORIES } from '../data/products';
import { COLOR_MAP } from './ProductCard';

const SIZES = [6, 7, 8, 9, 10, 11, 12];
const QUICK_COLORS = ['Black', 'White', 'Blue', 'Red', 'Grey', 'Volt'];

export default function FilterSidebar({ filters, onChange, onClear, className = '' }) {
  const set = (k, v) => onChange({ ...filters, [k]: v });

  return (
    <aside className={`shop-layout__filters ${className}`.trim()} aria-label="Product filters">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
        <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.12rem', fontWeight: 700 }}>
          Filters
        </h3>
        <button
          type="button"
          onClick={onClear}
          style={{
            border: 'none',
            background: 'none',
            color: 'var(--secondary)',
            fontWeight: 700,
            fontSize: '0.82rem',
            padding: 0,
          }}
        >
          Reset All
        </button>
      </div>

      <label htmlFor="filter-cat" className="filter-field-label">
        Category
      </label>
      <select
        id="filter-cat"
        value={filters.category || ''}
        onChange={(e) => set('category', e.target.value)}
      >
        <option value="">All Categories</option>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>

      <p className="filter-field-label" style={{ marginBottom: '0.45rem' }}>
        Brand
      </p>
      <div className="filter-brand-list">
        {BRANDS.map((b) => (
          <label key={b} className="filter-brand-item">
            <input
              type="checkbox"
              checked={filters.brand?.includes(b) || false}
              onChange={(e) => {
                const cur = filters.brand || [];
                set('brand', e.target.checked ? [...cur, b] : cur.filter((x) => x !== b));
              }}
            />
            <span>{b}</span>
          </label>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
        <div>
          <label htmlFor="filter-min" className="filter-field-label">
            Min ₹
          </label>
          <input
            id="filter-min"
            type="number"
            placeholder="0"
            value={filters.minPrice || ''}
            onChange={(e) => set('minPrice', e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="filter-max" className="filter-field-label">
            Max ₹
          </label>
          <input
            id="filter-max"
            type="number"
            placeholder="3000"
            value={filters.maxPrice || ''}
            onChange={(e) => set('maxPrice', e.target.value)}
          />
        </div>
      </div>

      <label htmlFor="filter-rating" className="filter-field-label">
        Minimum Rating
      </label>
      <select
        id="filter-rating"
        value={filters.minRating || ''}
        onChange={(e) => set('minRating', e.target.value)}
      >
        <option value="">Any Rating</option>
        <option value="4">4★ &amp; above</option>
        <option value="4.5">4.5★ &amp; above</option>
      </select>

      <p className="filter-field-label" style={{ marginBottom: '0.5rem' }}>
        Size (UK)
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
        {SIZES.map((s) => {
          const active = String(filters.size) === String(s);
          return (
            <button
              key={s}
              type="button"
              onClick={() => set('size', active ? '' : String(s))}
              style={{
                minWidth: 38,
                height: 34,
                borderRadius: 8,
                border: active ? '2px solid var(--black)' : '1.5px solid var(--gray-200)',
                background: active ? 'var(--black)' : '#fff',
                color: active ? '#fff' : 'var(--black)',
                fontWeight: 700,
                fontSize: '0.82rem',
                transition: 'all var(--transition)',
              }}
            >
              {s}
            </button>
          );
        })}
      </div>

      <label htmlFor="filter-color" className="filter-field-label">
        Colorway
      </label>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.55rem' }}>
        {QUICK_COLORS.map((c) => {
          const active = (filters.color || '').toLowerCase() === c.toLowerCase();
          return (
            <button
              key={c}
              type="button"
              onClick={() => set('color', active ? '' : c)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.32rem',
                padding: '0.26rem 0.6rem',
                borderRadius: 999,
                border: active ? '1.5px solid var(--black)' : '1px solid var(--gray-200)',
                background: active ? 'var(--black)' : 'var(--gray-50)',
                color: active ? '#fff' : 'var(--black)',
                fontSize: '0.75rem',
                fontWeight: 700,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  background: COLOR_MAP[c] || '#6b7280',
                  border: '1px solid rgba(0,0,0,0.2)',
                }}
              />
              {c}
            </button>
          );
        })}
      </div>
      <input
        id="filter-color"
        placeholder="Or type color (e.g. Navy)"
        value={filters.color || ''}
        onChange={(e) => set('color', e.target.value)}
      />
    </aside>
  );
}
