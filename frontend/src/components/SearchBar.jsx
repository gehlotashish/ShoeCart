import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';

export default function SearchBar({ onClose, compact = false }) {
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const submit = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    navigate(`/search?q=${encodeURIComponent(q.trim())}`);
    onClose?.();
  };
  return (
    <form onSubmit={submit} style={{ display: 'flex', gap: 8, alignItems: 'center', flex: compact ? 1 : undefined }}>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search shoes..." aria-label="Search" autoFocus={compact}
        style={{ flex: 1, padding: '8px 16px', border: '2px solid var(--gray-200)', borderRadius: 999, minWidth: compact ? 100 : 280 }} />
      <button type="submit" className="navbar__icon" aria-label="Search"><Search size={18} /></button>
      {compact && onClose && <button type="button" className="navbar__icon" onClick={onClose}><X size={18} /></button>}
    </form>
  );
}
