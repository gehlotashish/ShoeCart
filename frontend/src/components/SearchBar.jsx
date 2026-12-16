import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';

export default function SearchBar({ onClose, compact = false, initialValue = '' }) {
  const [q, setQ] = useState(initialValue);
  const navigate = useNavigate();

  const submit = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    navigate(`/search?q=${encodeURIComponent(q.trim())}`);
    onClose?.();
  };

  return (
    <form
      onSubmit={submit}
      style={{
        display: 'flex',
        gap: 8,
        alignItems: 'center',
        flex: compact ? 1 : undefined,
        maxWidth: compact ? '100%' : 360,
      }}
    >
      <div style={{ position: 'relative', flex: 1 }}>
        <Search
          size={16}
          style={{
            position: 'absolute',
            left: 14,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--gray-400)',
            pointerEvents: 'none',
          }}
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search sneakers, brands, styles..."
          aria-label="Search"
          autoFocus={compact}
          style={{
            width: '100%',
            padding: '0.62rem 1rem 0.62rem 2.45rem',
            border: '1.5px solid var(--gray-200)',
            borderRadius: 999,
            background: 'var(--gray-50)',
            font: 'inherit',
            fontSize: '0.9rem',
            minWidth: compact ? 100 : 250,
          }}
        />
      </div>
      <button type="submit" className="btn btn-primary btn-sm" aria-label="Search">
        Search
      </button>
      {compact && onClose && (
        <button type="button" className="navbar__icon" onClick={onClose} aria-label="Close search">
          <X size={18} />
        </button>
      )}
    </form>
  );
}
