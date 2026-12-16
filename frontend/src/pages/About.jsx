import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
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
    desc: 'Inspect flagship silhouettes in real time on our homepage showcase.',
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
        <motion.section
          className="page-hero"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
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
            <div className="page-hero__visual-frame">
              <img src="/images/shoe-3d-crimson.jpg" alt="ShoeKart Collection" />
            </div>
          </div>
        </motion.section>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '1.5rem',
          }}
        >
          {HIGHLIGHTS.map(({ icon: Icon, title, desc }, idx) => (
            <motion.div
              key={title}
              className="premium-card"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
              style={{ padding: '1.6rem' }}
            >
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 13,
                  background: 'var(--black)',
                  color: 'var(--accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1.05rem',
                  boxShadow: '0 8px 18px rgba(12, 13, 18, 0.16)',
                }}
              >
                <Icon size={22} />
              </div>
              <h2 style={{ fontSize: '1.1rem', fontFamily: 'var(--font-display)', margin: '0 0 0.5rem' }}>
                {title}
              </h2>
              <p style={{ margin: 0, color: 'var(--gray-600)', fontSize: '0.9rem' }}>{desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </main>
  );
}
