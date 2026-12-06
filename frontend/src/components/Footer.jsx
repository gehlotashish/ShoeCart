import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <Link to="/" className="navbar__logo" style={{ color: '#fff', marginBottom: '0.75rem' }}>
            <b>S</b>hoe<b>K</b><span>art</span>
          </Link>
          <p style={{ color: '#9ca3af', fontSize: 14, maxWidth: 290, margin: '0.5rem 0 1rem' }}>
            Engineered silhouettes, iconic drops, and verified authentic sneakers delivered across India.
          </p>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--accent)',
              padding: '0.32rem 0.75rem',
              borderRadius: 999,
              border: '1px solid rgba(229, 255, 0, 0.28)',
              background: 'rgba(229, 255, 0, 0.08)',
            }}
          >
            Verified Drops · Est. 2026
          </span>
        </div>
        <div>
          <h4>Shop</h4>
          <Link to="/shop">All Sneakers</Link>
          <Link to="/shop?new=true">New Arrivals</Link>
          <Link to="/category/Running">Running</Link>
          <Link to="/category/Basketball">Basketball</Link>
          <Link to="/offers">Offers &amp; Deals</Link>
        </div>
        <div>
          <h4>Support</h4>
          <Link to="/contact">Contact Us</Link>
          <Link to="/contact">Shipping &amp; Delivery</Link>
          <Link to="/contact">Returns &amp; Exchanges</Link>
          <Link to="/profile">Track Orders</Link>
        </div>
        <div>
          <h4>Company</h4>
          <Link to="/about">About ShoeKart</Link>
          <Link to="/wishlist">Saved Wishlist</Link>
          <Link to="/cart">Shopping Cart</Link>
        </div>
      </div>
      <div className="container footer__bottom">
        <span>© {new Date().getFullYear()} ShoeKart. All rights reserved.</span>
        <span>100% Authentic · Free Delivery Above ₹1,999 · 30-Day Returns</span>
      </div>
    </footer>
  );
}
