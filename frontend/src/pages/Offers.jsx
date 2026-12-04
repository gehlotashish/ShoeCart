import { useMemo, useState } from 'react';
import { Copy, Tag, Check, Sparkles } from 'lucide-react';
import { useProducts } from '../context/ProductsContext';
import ProductGrid from '../components/ProductGrid';
import QuickViewModal from '../components/QuickViewModal';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { PROMOS } from '../utils/promos';

const DEALS = [
  { ...PROMOS.SUMMER50, title: 'Seasonal Drop 15% Off' },
  { ...PROMOS.FREESHIP, title: 'Free Express Delivery' },
  { ...PROMOS.STEPUP10, title: 'Instant 10% Savings' },
];

/**
 * Offers & deals page featuring ticket-style promo codes with 1-click Apply and discounted sneakers.
 */
export default function Offers() {
  const { products } = useProducts();
  const [quickProduct, setQuickProduct] = useState(null);
  const { addToCart, promoCode, applyPromo } = useCart();
  const { showToast } = useToast();

  const discounted = useMemo(
    () => [...products].filter((p) => p.discount > 0).sort((a, b) => b.discount - a.discount),
    [products]
  );

  const copyCode = (code) => {
    navigator.clipboard?.writeText(code);
    showToast(`Copied promo code: ${code}`);
  };

  const handleApply = (code) => {
    const res = applyPromo(code);
    if (res.valid) {
      showToast(res.message);
    } else {
      navigator.clipboard?.writeText(code);
      showToast(`${res.message} Code copied!`);
    }
  };

  return (
    <main className="page">
      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <section className="page-hero">
          <div>
            <span className="page-hero__eyebrow">
              <Sparkles size={13} /> Limited Time Deals
            </span>
            <h1 className="section-title" style={{ color: '#fff' }}>
              Exclusive Sneaker Offers
            </h1>
            <p className="page-hero__desc">
              Grab up to 29% off on {discounted.length} markdown pairs — stack extra savings with
              verified ShoeKart promo tickets below.
            </p>
          </div>
          <div className="page-hero__visual">
            <img
              src="/images/shoe-3d-volt.jpg"
              alt="Featured Offer Sneaker"
              style={{ borderRadius: 'var(--radius-lg)', maxHeight: 220 }}
            />
          </div>
        </section>

        <div className="promo-tickets-grid">
          {DEALS.map((deal) => {
            const active = promoCode === deal.code;
            return (
              <div key={deal.code} className={`promo-ticket ${active ? 'is-active' : ''}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <span className="promo-ticket__code">{deal.code}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', fontWeight: 700, color: 'var(--secondary)' }}>
                    <Tag size={14} /> {deal.title}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--gray-600)' }}>{deal.label}</p>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto', paddingTop: '0.35rem' }}>
                  <button
                    type="button"
                    className={active ? 'btn btn-accent' : 'btn btn-primary'}
                    onClick={() => handleApply(deal.code)}
                    style={{ flex: 1, padding: '0.5rem 0.9rem', fontSize: '0.84rem' }}
                  >
                    {active ? (
                      <>
                        <Check size={14} /> Applied
                      </>
                    ) : (
                      'Apply to Cart'
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => copyCode(deal.code)}
                    aria-label={`Copy ${deal.code}`}
                    style={{ padding: '0.5rem 0.85rem', fontSize: '0.84rem' }}
                  >
                    <Copy size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="section-head">
          <div>
            <h2 className="section-title">Top Markdowns</h2>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              Sorted by highest discount first
            </p>
          </div>
        </div>

        <ProductGrid
          products={discounted}
          onQuickView={setQuickProduct}
          onAddToCart={(p, size, color) => {
            const chosenSize = size ?? p.sizes[0];
            const chosenColor = color ?? p.colors[0];
            addToCart(p, chosenSize, chosenColor, 1);
            showToast(`${p.name} (${chosenColor}, UK ${chosenSize}) added to cart`);
          }}
        />
      </div>

      <QuickViewModal product={quickProduct} onClose={() => setQuickProduct(null)} />
    </main>
  );
}
