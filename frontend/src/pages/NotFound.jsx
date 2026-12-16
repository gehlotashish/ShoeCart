import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

/**
 * Fallback 404 page for unmatched routes.
 */
export default function NotFound() {
  return (
    <main className="page">
      <div className="container" style={{ padding: '5.5rem 0', textAlign: 'center' }}>
        <span className="eyebrow-tag eyebrow-tag--dark" style={{ marginBottom: '1rem' }}>
          Error 404
        </span>
        <p
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(4rem, 10vw, 6.5rem)',
            fontWeight: 700,
            lineHeight: 0.95,
            margin: '0 0 0.5rem',
            letterSpacing: '-0.05em',
            color: 'var(--secondary)',
          }}
        >
          404
        </p>
        <h1 className="section-title">Page Not Found</h1>
        <p className="section-sub">The page you are looking for doesn&apos;t exist or was moved.</p>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/" className="btn btn-primary">
            Back Home <ArrowRight size={16} />
          </Link>
          <Link to="/shop" className="btn btn-outline">
            Browse Shop
          </Link>
        </div>
      </div>
    </main>
  );
}
