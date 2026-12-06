/**
 * Calculate maximum stock remaining for a product across all variants in cart,
 * optionally excluding one cart item key (e.g. when updating an existing line item).
 */
export function getAvailableStockForProduct(items, productId, totalStock, excludeKey = null) {
  if (!Number.isFinite(Number(totalStock))) return Infinity;
  const maxStock = Math.max(0, Number(totalStock));
  const usedElsewhere = (items || []).reduce((sum, item) => {
    if (item.productId === productId && item.key !== excludeKey) {
      return sum + Math.max(1, Number(item.quantity) || 1);
    }
    return sum;
  }, 0);
  return Math.max(0, maxStock - usedElsewhere);
}

/**
 * Compute updated cart items when adding a product variant while enforcing stock limits.
 */
export function computeAddToCart(items, product, size, color, quantity = 1) {
  const reqQty = Math.max(1, Number(quantity) || 1);
  const key = `${product.id}-${size}-${color}`;
  const hasStockLimit = Number.isFinite(Number(product.stock));
  const stockLimit = hasStockLimit ? Math.max(0, Number(product.stock)) : Infinity;

  if (stockLimit <= 0) {
    return { items, ok: false, reason: 'out_of_stock', added: 0, stock: 0 };
  }

  const usedTotal = (items || []).reduce(
    (sum, i) => (i.productId === product.id ? sum + Math.max(1, Number(i.quantity) || 1) : sum),
    0
  );
  const remaining = Math.max(0, stockLimit - usedTotal);
  if (remaining <= 0) {
    return { items, ok: false, reason: 'stock_limit', added: 0, stock: stockLimit };
  }

  const added = Math.min(reqQty, remaining);
  const existing = (items || []).find((i) => i.key === key);
  const nextItems = existing
    ? items.map((i) => (i.key === key ? { ...i, quantity: i.quantity + added } : i))
    : [
        ...items,
        {
          key,
          productId: product.id,
          name: product.name,
          brand: product.brand,
          price: product.price,
          oldPrice: product.oldPrice,
          image: product.colorImages?.[color] || product.images?.[0] || '',
          size,
          color,
          quantity: added,
        },
      ];

  return {
    items: nextItems,
    ok: true,
    added,
    clamped: added < reqQty,
    stock: stockLimit,
  };
}

/**
 * Add a product to cart and display consistent success or stock-limit feedback.
 */
export function addToCartWithToast(addToCart, showToast, product, size, color, quantity = 1) {
  const chosenSize = size ?? product.sizes?.[0];
  const chosenColor = color ?? product.colors?.[0];
  const res = addToCart(product, chosenSize, chosenColor, quantity);
  if (res && !res.ok) {
    const msg =
      res.reason === 'out_of_stock'
        ? `${product.name} is currently out of stock`
        : `Only ${res.stock} in stock for ${product.name}`;
    showToast(msg, 'error');
    return res;
  }
  if (res?.clamped) {
    showToast(`Added ${res.added} × ${product.name} (max stock reached)`);
    return res;
  }
  showToast(`${product.name} (${chosenColor}, UK ${chosenSize}) added to cart`);
  return res;
}
