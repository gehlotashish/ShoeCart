import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, RotateCcw, CreditCard } from 'lucide-react';

const TRUST_STRIP = [
  { icon: ShieldCheck, label: '100% Verified Authentic' },
  { icon: Truck, label: 'Free Express Above ₹1,999' },
  { icon: RotateCcw, label: '30-Day Easy Exchanges' },
  { icon: CreditCard, label: 'UPI · Cards · Cash on Delivery' },
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
            gap: '0.85rem',
            paddingBottom: '2.5rem',
            marginBottom: '2.75rem',
            borderBottom: '1px solid #262830',
          }}
        >
          {TRUST_STRIP.map(({ icon: Icon, label }) => (
            <div
              key={label}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.7rem',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius)',
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <Icon size={18} color="var(--accent)" />
              <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#e2e8f0' }}>{label}</span>
            </div>
          ))}
        </div>

        <div className="footer__grid">
          <div>
            <Link to="/" className="navbar__logo" style={{ color: '#fff', marginBottom: '0.75rem' }}>
              <span
                className="navbar__logo-mark"
                style={{ background: 'var(--accent)', color: 'var(--black)' }}
                aria-hidden="true"
              >
                SK
              </span>
              <b>
                Shoe<span>Kart</span>
              </b>
            </Link>
            <p style={{ color: '#9ca3af', fontSize: 14, maxWidth: 300, margin: '0.6rem 0 1.1rem' }}>
              Engineered silhouettes, iconic drops, and verified authentic sneakers delivered across India.
            </p>
            <span className="eyebrow-tag eyebrow-tag--glass">Verified Drops · Est. 2026</span>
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

        <div className="footer__bottom">
          <span>© {new Date().getFullYear()} ShoeKart. All rights reserved.</span>
          <span>100% Authentic · Free Delivery Above ₹1,999 · 30-Day Returns</span>
        </div>
      </div>
    </footer>
  );
}
