export default function Loader({ fullPage = false, label = 'Loading...' }) {
  return (
    <div role="status" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', minHeight: fullPage ? '60vh' : undefined }}>
      <div aria-hidden="true" style={{ width: 40, height: 40, border: '3px solid var(--gray-200)', borderTopColor: 'var(--black)', borderRadius: '50%', animation: 'spin .7s linear infinite' }} />
      <span className="sr-only">{label}</span>
    </div>
  );
}
