import { Link } from 'react-router-dom';

/**
 * Fallback 404 page for unmatched routes.
 */
export default function NotFound() {
  return (
    <main className="page">
      <div className="container" style={{ padding: '5rem 0', textAlign: 'center' }}>
        <p style={{ fontSize: '4rem', fontWeight: 900, margin: 0, color: 'var(--secondary)' }}>404</p>
        <h1 className="section-title">Page Not Found</h1>
        <p className="section-sub">The page you are looking for doesn&apos;t exist or was moved.</p>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/" className="btn btn-primary">
            Back Home
          </Link>
          <Link to="/shop" className="btn btn-outline">
            Browse Shop
          </Link>
        </div>
      </div>
    </main>
  );
}
