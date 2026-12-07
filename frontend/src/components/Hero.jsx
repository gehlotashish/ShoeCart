import { Suspense, lazy, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { formatPrice, getProductById as getStaticProductById } from '../data/products';
import { useProducts } from '../context/ProductsContext';
import Loader from './Loader';

const Product3DViewer = lazy(() => import('./Product3DViewer'));

const heroContainer = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.08, delayChildren: 0.04 },
  },
};

const heroItem = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

export default function Hero() {
  const { getProductById } = useProducts();
  const heroShoe = getProductById('16') || getStaticProductById('16');

  useEffect(() => {
    // Preload the compressed GLB alongside lazy JS chunks so 3D startup has no network waterfall
    if (typeof document === 'undefined') return undefined;
    const href = '/models/hero-sneaker.glb';
    if (document.querySelector(`link[rel="preload"][href="${href}"]`)) return undefined;
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'fetch';
    link.href = href;
    link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
    return undefined;
  }, []);

  return (
    <div className="hero-wrap">
      <section className="container hero">
        <motion.div variants={heroContainer} initial="hidden" animate="show">
          <motion.p className="hero__eyebrow" variants={heroItem}>
            <Sparkles size={14} /> 2026 Sneaker Drop
          </motion.p>
          <motion.h1 className="hero__title" variants={heroItem}>
            STEP INTO THE <span>FUTURE</span>
          </motion.h1>
          <motion.p className="hero__sub" variants={heroItem}>
            Discover race-day runners, court icons, and street-ready silhouettes built for all-day
            comfort and standout style.
          </motion.p>
          <motion.div className="hero__btns" variants={heroItem}>
            <Link to="/shop" className="btn btn-primary">
              Shop Now <ArrowRight size={18} />
            </Link>
            <Link to="/offers" className="btn btn-outline">
              View Offers
            </Link>
          </motion.div>

          <motion.div className="hero__stats" variants={heroItem}>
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
          </motion.div>
        </motion.div>

        <div className="hero__canvas">
          <Suspense fallback={<Loader label="Loading 3D sneaker" />}>
            <Product3DViewer
              modelUrl="/models/hero-sneaker.glb"
              accent="#E5FF00"
              height="100%"
              showBadge={false}
              showControls={false}
            />
          </Suspense>

          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              padding: '2.25rem 18px 18px',
              background:
                'linear-gradient(to top, rgba(10, 11, 15, 0.9) 0%, rgba(10, 11, 15, 0.48) 58%, transparent 100%)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1rem',
              zIndex: 3,
              pointerEvents: 'none',
            }}
          >
            <div style={{ color: '#fff' }}>
              <strong style={{ display: 'block', fontSize: '1.1rem', letterSpacing: '-0.01em' }}>
                {heroShoe.name} · {formatPrice(heroShoe.price)}
              </strong>
              <span style={{ fontSize: '0.8rem', color: '#b4bac6' }}>
                {heroShoe.discount > 0 ? `${heroShoe.discount}% Off · ` : ''}Drag to rotate 360°
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
