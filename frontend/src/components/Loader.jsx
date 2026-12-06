export default function Loader({ fullPage = false, label = 'Loading...' }) {
  return (
    <div
      role="status"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.75rem',
        padding: '2rem',
        minHeight: fullPage ? '60vh' : undefined,
      }}
    >
      <div style={{ position: 'relative', width: 44, height: 44 }}>
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            border: '3px solid var(--gray-200)',
            borderTopColor: 'var(--black)',
            borderRadius: '50%',
            animation: 'spin 0.72s linear infinite',
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 7,
            border: '2px solid transparent',
            borderBottomColor: 'var(--secondary)',
            borderRadius: '50%',
            animation: 'spin 1.1s linear infinite reverse',
          }}
        />
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
