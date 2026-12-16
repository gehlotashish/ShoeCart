import { Minus, Plus } from 'lucide-react';

export default function QuantitySelector({ value, onChange, min = 1, max = 10 }) {
  const btnStyle = {
    width: 38,
    height: 38,
    border: 'none',
    background: 'var(--gray-50)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--black)',
    transition: 'background-color var(--transition)',
  };
  return (
    <div
      style={{
        display: 'inline-flex',
        border: '1.5px solid var(--gray-200)',
        borderRadius: 'var(--radius)',
        overflow: 'hidden',
        background: 'var(--white)',
      }}
    >
      <button
        type="button"
        style={btnStyle}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label="Decrease"
      >
        <Minus size={15} />
      </button>
      <span
        style={{
          minWidth: 38,
          textAlign: 'center',
          lineHeight: '38px',
          fontWeight: 700,
          fontSize: '0.92rem',
          fontVariantNumeric: 'tabular-nums',
        }}
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        style={btnStyle}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="Increase"
      >
        <Plus size={15} />
      </button>
    </div>
  );
}
