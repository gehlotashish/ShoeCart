import { Star } from 'lucide-react';

export default function Rating({ value = 0, reviews, size = 16, showValue = false }) {
  return (
    <div aria-label={`Rating ${value} out of 5`} style={{ display: 'flex', alignItems: 'center', gap: '.35rem', flexWrap: 'wrap' }}>
      <div style={{ display: 'flex', gap: 2 }}>
        {[1, 2, 3, 4, 5].map((s) => (
          <Star key={s} size={size} fill={s <= Math.round(value) ? 'var(--accent)' : 'transparent'} color={s <= Math.round(value) ? 'var(--accent)' : 'var(--gray-400)'} />
        ))}
      </div>
      {showValue && <span style={{ fontWeight: 600, fontSize: '.875rem' }}>{value.toFixed(1)}</span>}
      {reviews != null && <span style={{ fontSize: '.8125rem', color: 'var(--gray-600)' }}>({reviews})</span>}
    </div>
  );
}
