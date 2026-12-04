import { Minus, Plus } from 'lucide-react';

export default function QuantitySelector({ value, onChange, min = 1, max = 10 }) {
  const btn = { width: 40, height: 40, border: 'none', background: 'var(--gray-100)', display: 'flex', alignItems: 'center', justifyContent: 'center' };
  return (
    <div style={{ display: 'inline-flex', border: '2px solid var(--gray-200)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
      <button type="button" style={btn} onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label="Decrease"><Minus size={16} /></button>
      <span style={{ minWidth: 40, textAlign: 'center', lineHeight: '40px', fontWeight: 600 }} aria-live="polite">{value}</span>
      <button type="button" style={btn} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="Increase"><Plus size={16} /></button>
    </div>
  );
}
