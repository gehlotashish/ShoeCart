import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, RotateCcw, Box, ArrowRight } from 'lucide-react';

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: '100% Authentic Pairs',
    desc: 'Every sneaker is verified directly from authorized brand partners.',
  },
  {
    icon: Box,
    title: 'Interactive 3D Preview',
    desc: 'Inspect silhouettes in real time before picking your size and colorway.',
  },
  {
    icon: Truck,
    title: 'Fast Nationwide Delivery',
    desc: 'Free express shipping on orders ₹1,999 and above across India.',
  },
  {
    icon: RotateCcw,
    title: 'Easy 30-Day Returns',
    desc: 'Hassle-free size exchanges and returns on unworn footwear.',
  },
];

/**
 * Brand story and service guarantees page.
 */
export default function About() {
  return (
    <main className="page">
      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <section className="page-hero">
          <div>
            <span className="page-hero__eyebrow">Our Story</span>
            <h1 className="section-title" style={{ color: '#fff' }}>
              Built for Every Step
            </h1>
            <p className="page-hero__desc" style={{ marginBottom: '1.5rem' }}>
              ShoeKart brings together iconic heritage silhouettes, race-day runners, and everyday
              streetwear staples from Nike, Jordan, Adidas, New Balance, Puma, Asics, Reebok, and
              Under Armour — all in one modern storefront.
            </p>
            <Link to="/shop" className="btn btn-accent">
              Explore Collection <ArrowRight size={16} />
            </Link>
          </div>
          <div className="page-hero__visual">
            <img
              src="/images/shoe-3d-crimson.jpg"
              alt="ShoeKart Collection"
              style={{ borderRadius: 'var(--radius-lg)', maxHeight: 220 }}
            />
          </div>
        </section>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1.5rem',
          }}
        >
          {HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              style={{
                background: '#fff',
                border: '1px solid var(--gray-200)',
                boxShadow: 'var(--shadow)',
                borderRadius: 'var(--radius-lg)',
                padding: '1.5rem',
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: 'var(--accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem',
                }}
              >
                <Icon size={22} />
              </div>
              <h2 style={{ fontSize: '1.1rem', margin: '0 0 0.5rem' }}>{title}</h2>
              <p style={{ margin: 0, color: 'var(--gray-600)', fontSize: '0.9rem' }}>{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
