import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Truck, RotateCcw, Box } from 'lucide-react';
import Hero from '../components/Hero';
import BrandLogo from '../components/BrandLogo';
import ProductGrid from '../components/ProductGrid';
import QuickViewModal from '../components/QuickViewModal';
import { CategoryGrid } from '../components/CategoryCard';
import { BRANDS, formatPrice, getProductById as getStaticProductById } from '../data/products';
import { useProducts } from '../context/ProductsContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { addToCartWithToast } from '../utils/cartHelpers';

const SALE_END = new Date('2026-12-31T23:59:59').getTime();

const SERVICE_PILLARS = [
  { icon: ShieldCheck, title: '100% Authentic', desc: 'Verified directly from authorized brand distributors.' },
  { icon: Box, title: '360° 3D Inspection', desc: 'Preview studio colorways and textures before you buy.' },
  { icon: Truck, title: 'Free Delivery ₹1,999+', desc: 'Tracked express shipping across all Indian pin codes.' },
  { icon: RotateCcw, title: '30-Day Exchanges', desc: 'Simple size swaps and returns on unworn pairs.' },
];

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
                  aria-label={`Shop ${brand}`}
                  title={brand}
                  className="brand-strip__item"
                >
                  <BrandLogo brand={brand} />
                </Link>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="container" style={{ paddingTop: '2.5rem' }} aria-label="Store guarantees">
        <div className="pillars-strip">
          {SERVICE_PILLARS.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="pillar-card">
              <div className="pillar-card__icon">
                <Icon size={18} />
              </div>
              <div>
                <h2 className="pillar-card__title">{title}</h2>
                <p className="pillar-card__desc">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container section-band">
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

      <section className="container" style={{ paddingBottom: '4.5rem' }}>
        <div className="section-head">
          <div>
            <h2 className="section-title">Shop by Category</h2>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              Find the right silhouette for court, track, or street
            </p>
          </div>
          <Link to="/shop" className="btn btn-outline">
            Explore Catalog <ArrowRight size={16} />
          </Link>
        </div>
        <CategoryGrid />
      </section>

      <section className="home-feature-band">
        <div className="container home-feature-grid">
          <div>
            <span className="eyebrow-tag eyebrow-tag--glass" style={{ marginBottom: '1rem' }}>
              LIMITED EDITION · PRODUCT #16
            </span>
            <h2 className="section-title" style={{ color: '#fff' }}>
              THE SHOE OF THE FUTURE
            </h2>
            <p style={{ fontSize: 19, color: 'var(--accent)', margin: '0.5rem 0 0.35rem', fontWeight: 700 }}>
              Engineered for speed.
            </p>
            <p style={{ fontSize: 16.5, color: '#cbd5e1', margin: '0 0 1.5rem' }}>
              Designed for movement. Sculpted tactical knit with energy-return cushioning and seamless chassis stability.
            </p>

            <div className="home-feature-specs">
              <div className="home-feature-spec">
                <strong>Upper</strong>
                <span>3D Tactical Knit</span>
              </div>
              <div className="home-feature-spec">
                <strong>Midsole</strong>
                <span>Dual-Density EVA</span>
              </div>
              <div className="home-feature-spec">
                <strong>Studio View</strong>
                <span>4 Custom Finishes</span>
              </div>
            </div>

            <div className="home-feature__actions" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/product/16" className="btn btn-accent">
                Explore Pair <ArrowRight size={16} />
              </Link>
              <Link to="/product/16" className="btn btn-outline-light">
                Buy Now — {formatPrice(heroShoe.price)}
              </Link>
            </div>
          </div>

          <div
            style={{
              position: 'relative',
              borderRadius: 24,
              overflow: 'hidden',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              background: '#0a0c10',
              boxShadow: '0 28px 64px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(229, 255, 0, 0.08)',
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

      <section className="container section-band">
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
          <div style={{ position: 'relative', zIndex: 1 }}>
            <span className="eyebrow-tag eyebrow-tag--volt" style={{ marginBottom: '0.85rem' }}>
              SEASONAL DROP · CODE SUMMER50
            </span>
            <h2 className="section-title" style={{ color: '#fff' }}>
              UP TO 50% OFF SELECT PAIRS
            </h2>
            <p style={{ margin: 0, color: '#cbd5e1', fontWeight: 500, maxWidth: 520, marginInline: 'auto' }}>
              Grab limited-stock markdowns and stack 15% extra savings before the drop timer hits zero
            </p>
            <Countdown />
            <div>
              <Link to="/offers" className="btn btn-accent">
                Shop Offers <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <QuickViewModal product={quickProduct} onClose={() => setQuickProduct(null)} />
    </main>
  );
}
