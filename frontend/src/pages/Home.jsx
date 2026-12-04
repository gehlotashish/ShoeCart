import { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import Hero from '../components/Hero';
import ProductGrid from '../components/ProductGrid';
import QuickViewModal from '../components/QuickViewModal';
import { CategoryGrid } from '../components/CategoryCard';
import Loader from '../components/Loader';

const Product3DViewer = lazy(() => import('../components/Product3DViewer'));
import { BRANDS } from '../data/products';
import { useProducts } from '../context/ProductsContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

const SALE_END = new Date('2026-12-31T23:59:59').getTime();

function Countdown() {
  const [left, setLeft] = useState(() => Math.max(0, SALE_END - Date.now()));

  useEffect(() => {
    const timer = setInterval(() => {
      setLeft(Math.max(0, SALE_END - Date.now()));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!left) return <p style={{ fontSize: 22, fontWeight: 800 }}>Offer Ended</p>;

  const units = [
    { label: 'Days', value: Math.floor(left / 86400000) },
    { label: 'Hours', value: Math.floor((left % 86400000) / 3600000) },
    { label: 'Mins', value: Math.floor((left % 3600000) / 60000) },
    { label: 'Secs', value: Math.floor((left % 60000) / 1000) },
  ];

  return (
    <div className="countdown-grid">
      {units.map((u) => (
        <div key={u.label} className="countdown-box">
          <strong>{String(u.value).padStart(2, '0')}</strong>
          <span>{u.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const { products } = useProducts();
  const newArrivals = products.filter((p) => p.newArrival).slice(0, 4);
  const featured = products.filter((p) => p.featured && !p.newArrival).slice(0, 4);
  const [quickProduct, setQuickProduct] = useState(null);

  const { addToCart } = useCart();
  const { showToast } = useToast();

  const handleAdd = (p, size, color) => {
    const chosenSize = size ?? p.sizes[0];
    const chosenColor = color ?? p.colors[0];
    addToCart(p, chosenSize, chosenColor, 1);
    showToast(`${p.name} (${chosenColor}, UK ${chosenSize}) added to cart`);
  };

  return (
    <main className="page">
      <Hero />

      <section className="brand-strip" aria-label="Featured brands">
        <div className="container brand-strip__inner">
          {BRANDS.map((brand) => (
            <Link
              key={brand}
              to={`/search?q=${encodeURIComponent(brand)}`}
              className="brand-strip__item"
            >
              {brand}
            </Link>
          ))}
        </div>
      </section>

      <section className="container" style={{ padding: '4rem 0' }}>
        <div className="section-head">
          <div>
            <h2 className="section-title">
              <span style={{ color: 'var(--secondary)' }}>NEW</span> ARRIVALS
            </h2>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              Fresh drops straight from the 2026 lineup
            </p>
          </div>
          <Link to="/shop?new=true" className="btn btn-outline">
            View All <ArrowRight size={16} />
          </Link>
        </div>
        <ProductGrid
          products={newArrivals}
          onQuickView={setQuickProduct}
          onAddToCart={handleAdd}
        />
      </section>

      <section className="container" style={{ paddingBottom: '4rem' }}>
        <div className="section-head">
          <div>
            <h2 className="section-title">Shop by Category</h2>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              Find the right silhouette for court, track, or street
            </p>
          </div>
        </div>
        <CategoryGrid />
      </section>

      <section className="home-feature-band">
        <div className="container home-feature-grid">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <span
              style={{
                display: 'inline-block',
                background: 'rgba(229,255,0,0.14)',
                color: 'var(--accent)',
                padding: '0.3rem 0.8rem',
                borderRadius: 999,
                fontWeight: 800,
                fontSize: '0.75rem',
                letterSpacing: '0.08em',
                marginBottom: '1rem',
              }}
            >
              LIMITED EDITION · PRODUCT #16
            </span>
            <h2 className="section-title" style={{ color: '#fff' }}>
              THE SHOE OF THE FUTURE
            </h2>
            <p style={{ fontSize: 19, color: 'var(--accent)', margin: '0.5rem 0 0.25rem', fontWeight: 700 }}>
              Engineered for speed.
            </p>
            <p style={{ fontSize: 17, color: '#cbd5e1', margin: '0 0 1.75rem' }}>
              Designed for movement. Spin the 3D studio preview to inspect every angle.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'inherit' }}>
              <Link to="/product/16" className="btn btn-accent">
                Explore Pair <ArrowRight size={16} />
              </Link>
              <Link
                to="/product/16"
                className="btn btn-outline"
                style={{ borderColor: 'rgba(255,255,255,0.35)', color: '#fff' }}
              >
                Buy Now — ₹2,199
              </Link>
            </div>
          </motion.div>
          <Suspense fallback={<Loader label="Loading 3D" />}>
            <Product3DViewer imageUrl="/images/shoe-3d-volt.jpg" accent="#E5FF00" height={400} />
          </Suspense>
        </div>
      </section>

      <section className="container" style={{ padding: '4rem 0' }}>
        <div className="section-head">
          <div>
            <h2 className="section-title">Best Sellers</h2>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              Most-loved pairs rated by our sneaker community
            </p>
          </div>
          <Link to="/shop" className="btn btn-outline">
            Browse Catalog <ArrowRight size={16} />
          </Link>
        </div>
        <ProductGrid
          products={featured}
          onQuickView={setQuickProduct}
          onAddToCart={handleAdd}
        />
      </section>

      <section className="container" style={{ paddingBottom: '4rem' }}>
        <div className="sale-banner">
          <span
            style={{
              display: 'inline-block',
              background: 'var(--secondary)',
              color: '#fff',
              padding: '0.3rem 0.85rem',
              borderRadius: 999,
              fontWeight: 800,
              fontSize: '0.78rem',
              marginBottom: '0.75rem',
            }}
          >
            SEASONAL SALE
          </span>
          <h2 className="section-title">UP TO 50% OFF</h2>
          <p style={{ margin: 0, color: 'var(--gray-800)', fontWeight: 600 }}>
            Grab limited-stock markdowns before the timer hits zero
          </p>
          <Countdown />
          <div>
            <Link to="/offers" className="btn btn-primary">
              Shop Offers <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <QuickViewModal product={quickProduct} onClose={() => setQuickProduct(null)} />
    </main>
  );
}
