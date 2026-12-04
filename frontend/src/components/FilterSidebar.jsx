import { BRANDS, CATEGORIES } from '../data/products';

const SIZES = [6, 7, 8, 9, 10, 11, 12];

export default function FilterSidebar({ filters, onChange, onClear, className = '' }) {
  const set = (k, v) => onChange({ ...filters, [k]: v });

  return (
    <aside className={`shop-layout__filters ${className}`.trim()}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
        <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Filters</h3>
        <button
          type="button"
          onClick={onClear}
          style={{
            border: 'none',
            background: 'none',
            color: 'var(--secondary)',
            fontWeight: 700,
            fontSize: '0.82rem',
          }}
        >
          Reset All
        </button>
      </div>

      <label htmlFor="filter-cat">Category</label>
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

      <p style={{ fontWeight: 700, fontSize: '0.85rem', margin: '1rem 0 0.45rem' }}>Brand</p>
      <div style={{ display: 'grid', gap: '0.35rem' }}>
        {BRANDS.map((b) => (
          <label
            key={b}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              margin: 0,
              fontWeight: 500,
              fontSize: '0.88rem',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={filters.brand?.includes(b) || false}
              onChange={(e) => {
                const cur = filters.brand || [];
                set('brand', e.target.checked ? [...cur, b] : cur.filter((x) => x !== b));
              }}
            />
            {b}
          </label>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
        <div>
          <label htmlFor="filter-min">Min ₹</label>
          <input
            id="filter-min"
            type="number"
            placeholder="0"
            value={filters.minPrice || ''}
            onChange={(e) => set('minPrice', e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="filter-max">Max ₹</label>
          <input
            id="filter-max"
            type="number"
            placeholder="3000"
            value={filters.maxPrice || ''}
            onChange={(e) => set('maxPrice', e.target.value)}
          />
        </div>
      </div>

      <label htmlFor="filter-rating">Minimum Rating</label>
      <select
        id="filter-rating"
        value={filters.minRating || ''}
        onChange={(e) => set('minRating', e.target.value)}
      >
        <option value="">Any Rating</option>
        <option value="4">4★ &amp; above</option>
        <option value="4.5">4.5★ &amp; above</option>
      </select>

      <p style={{ fontWeight: 700, fontSize: '0.85rem', margin: '1rem 0 0.45rem' }}>Size (UK)</p>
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
              }}
            >
              {s}
            </button>
          );
        })}
      </div>

      <label htmlFor="filter-color">Color</label>
      <input
        id="filter-color"
        placeholder="e.g. Black, Red, Volt"
        value={filters.color || ''}
        onChange={(e) => set('color', e.target.value)}
      />
    </aside>
  );
}
