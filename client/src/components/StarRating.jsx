import { Star } from 'lucide-react';

export default function StarRating({
  value = 0,
  onChange,
  size = 18,
  showNumeric = false,
  count
}) {
  const interactive = typeof onChange === 'function';

  return (
    <span className="star-row">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        return (
          <button
            key={star}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && onChange(star)}
            style={{
              background: 'none',
              border: 'none',
              padding: interactive ? '2px' : 0,
              cursor: interactive ? 'pointer' : 'default',
              display: 'inline-flex',
              color: filled ? '#f59e0b' : '#cbd5e1'
            }}
            aria-label={`${star} star`}
          >
            <Star size={size} fill={filled ? '#f59e0b' : 'none'} />
          </button>
        );
      })}
      {showNumeric && (
        <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#475569', marginLeft: 4 }}>
          {value > 0 ? value.toFixed(1) : 'New'}
          {typeof count === 'number' ? ` (${count})` : ''}
        </span>
      )}
    </span>
  );
}
