import ProductCard from './ProductCard';

export default function ProductGrid({ products, onQuickView, onAddToCart, emptyMessage }) {
  if (!products.length) {
    return (
      <div className="product-grid--empty">
        <p>{emptyMessage || 'No products found.'}</p>
      </div>
    );
  }

  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onQuickView={onQuickView}
          onAddToCart={onAddToCart}
        />
      ))}
    </div>
  );
}
