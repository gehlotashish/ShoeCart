import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import Loader from './Loader';

const Product3DViewer = lazy(() => import('./Product3DViewer'));

export default function Hero() {
  return (
    <div className="hero-wrap">
      <section className="container hero">
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <p className="hero__eyebrow">
            <Sparkles size={14} /> 2026 Sneaker Drop
          </p>
          <h1 className="hero__title">
            STEP INTO THE <span>FUTURE</span>
          </h1>
          <p className="hero__sub">
            Discover race-day runners, court icons, and street-ready silhouettes built for all-day
            comfort and standout style.
          </p>
          <div className="hero__btns">
            <Link to="/shop" className="btn btn-primary">
              Shop Now <ArrowRight size={18} />
            </Link>
            <Link to="/offers" className="btn btn-outline">
              View Offers
            </Link>
          </div>

          <div className="hero__stats">
            <div className="hero__stat">
              <strong>16+</strong>
              <span>Curated Drops</span>
            </div>
            <div className="hero__stat">
              <strong>8 Brands</strong>
              <span>100% Authentic</span>
            </div>
            <div className="hero__stat">
              <strong>Free Delivery</strong>
              <span>Orders ₹1,999+</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="hero__canvas"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.1 }}
        >
          <Suspense fallback={<Loader label="Loading 3D sneaker" />}>
            <Product3DViewer
              modelUrl="/models/hero-sneaker.glb"
              accent="#E5FF00"
              height="100%"
              showBadge
              badgeLabel="360° View"
              showControls
            />
          </Suspense>

          <div
            style={{
              position: 'absolute',
              bottom: 18,
              left: 18,
              right: 18,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1rem',
              zIndex: 3,
              pointerEvents: 'none',
            }}
          >
            <div style={{ color: '#fff' }}>
              <strong style={{ display: 'block', fontSize: '1.1rem' }}>
                Future Step Alpha · ₹2,199
              </strong>
              <span style={{ fontSize: '0.8rem', color: '#a1a1aa' }}>
                27% Off · Drag to rotate 360°
              </span>
            </div>
            <Link
              to="/product/16"
              className="btn btn-accent"
              style={{ padding: '0.55rem 1.1rem', fontSize: '0.85rem', pointerEvents: 'auto' }}
            >
              Explore Pair
            </Link>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
