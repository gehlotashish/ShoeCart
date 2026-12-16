import { Star } from 'lucide-react';

export default function Rating({ value = 0, reviews, size = 15, showValue = false }) {
  return (
    <div
      aria-label={`Rating ${value} out of 5`}
      style={{ display: 'flex', alignItems: 'center', gap: '0.38rem', flexWrap: 'wrap' }}
    >
      <div style={{ display: 'flex', gap: 2 }}>
        {[1, 2, 3, 4, 5].map((s) => {
          const filled = s <= Math.round(value);
          return (
            <Star
              key={s}
              size={size}
              fill={filled ? 'var(--star)' : 'transparent'}
              color={filled ? 'var(--star)' : 'var(--gray-300)'}
            />
          );
        })}
      </div>
      {showValue && (
        <span style={{ fontWeight: 700, fontSize: '0.86rem', fontVariantNumeric: 'tabular-nums' }}>
          {value.toFixed(1)}
        </span>
      )}
      {reviews != null && (
        <span
          style={{
            fontSize: '0.8rem',
            color: 'var(--gray-600)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          ({reviews})
        </span>
      )}
    </div>
  );
}
