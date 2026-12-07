import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Hero from '../components/Hero';
import ProductGrid from '../components/ProductGrid';
import QuickViewModal from '../components/QuickViewModal';
import { CategoryGrid } from '../components/CategoryCard';
import { BRANDS, formatPrice, getProductById as getStaticProductById } from '../data/products';
import { useProducts } from '../context/ProductsContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { addToCartWithToast } from '../utils/cartHelpers';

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
      {units.map((u) => {
        const display = String(u.value).padStart(2, '0');
        return (
          <div key={u.label} className="countdown-box">
            <strong>{display}</strong>
            <span>{u.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function Home() {
  const { products, getProductById } = useProducts();
  const heroShoe = getProductById('16') || getStaticProductById('16');
  const newArrivals = products.filter((p) => p.newArrival).slice(0, 4);
  const featured = products.filter((p) => p.featured && !p.newArrival).slice(0, 4);
  const [quickProduct, setQuickProduct] = useState(null);

  const { addToCart } = useCart();
  const { showToast } = useToast();

  const handleAdd = (p, size, color) => {
    addToCartWithToast(addToCart, showToast, p, size, color, 1);
  };

  return (
    <main className="page">
      <Hero />

      <section className="brand-strip" aria-label="Featured brands">
        <div className="brand-strip__track">
          {[0, 1].map((dup) => (
            <div key={dup} className="brand-strip__group" aria-hidden={dup === 1 || undefined}>
              {BRANDS.map((brand) => (
                <Link
                  key={`${dup}-${brand}`}
                  to={`/search?q=${encodeURIComponent(brand)}`}
                  tabIndex={dup === 1 ? -1 : undefined}
                  className="brand-strip__item"
                >
                  {brand}
                </Link>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="container" style={{ padding: '4.25rem 0' }}>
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

      <section className="container" style={{ paddingBottom: '4.25rem' }}>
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
          <div>
            <span
              style={{
                display: 'inline-block',
                background: 'rgba(229,255,0,0.14)',
                color: 'var(--accent)',
                padding: '0.32rem 0.85rem',
                borderRadius: 999,
                fontWeight: 800,
                fontSize: '0.74rem',
                letterSpacing: '0.08em',
                marginBottom: '1rem',
                border: '1px solid rgba(229, 255, 0, 0.25)',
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
              Designed for movement. Sculpted tactical knit with energy-return cushioning.
            </p>
            <div className="home-feature__actions" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/product/16" className="btn btn-accent">
                Explore Pair <ArrowRight size={16} />
              </Link>
              <Link
                to="/product/16"
                className="btn btn-outline"
                style={{ borderColor: 'rgba(255,255,255,0.35)', color: '#fff' }}
              >
                Buy Now — {formatPrice(heroShoe.price)}
              </Link>
            </div>
          </div>
          <div
            style={{
              position: 'relative',
              borderRadius: 24,
              overflow: 'hidden',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              background: '#0a0c10',
              boxShadow: '0 28px 64px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(229, 255, 0, 0.06)',
              aspectRatio: '4 / 3',
            }}
          >
            <img
              src="/images/future-showcase.jpg"
              alt={`${heroShoe.name} — Engineered for speed`}
              loading="lazy"
              decoding="async"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
          </div>
        </div>
      </section>

      <section className="container" style={{ padding: '4.25rem 0' }}>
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

      <section className="container" style={{ paddingBottom: '4.5rem' }}>
        <div className="sale-banner">
          <span
            style={{
              display: 'inline-block',
              background: 'var(--secondary)',
              color: '#fff',
              padding: '0.32rem 0.9rem',
              borderRadius: 999,
              fontWeight: 800,
              fontSize: '0.76rem',
              letterSpacing: '0.06em',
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
