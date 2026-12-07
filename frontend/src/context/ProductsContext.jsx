import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { products as fallbackProducts } from '../data/products';
import { apiRequest } from '../utils/api';

const ProductsContext = createContext(null);

function isValidSneakerProduct(item) {
  return Boolean(
    item &&
      typeof item.id === 'string' &&
      item.id.length > 0 &&
      typeof item.name === 'string' &&
      item.name.length > 0 &&
      Number.isFinite(Number(item.price)) &&
      Array.isArray(item.images) &&
      item.images.length > 0
  );
}

export function ProductsProvider({ children }) {
  const [products, setProducts] = useState(fallbackProducts);
  const [loading, setLoading] = useState(false);
  const [apiConnected, setApiConnected] = useState(false);

  const refreshProducts = useCallback(async () => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), 8000) : null;
    try {
      const data = await apiRequest('/api/products', controller ? { signal: controller.signal } : {});
      const valid = Array.isArray(data.products) ? data.products.filter(isValidSneakerProduct) : [];
      if (valid.length > 0) {
        setProducts(valid);
        setApiConnected(true);
      } else {
        setApiConnected(false);
      }
    } catch {
      // Keep static fallback catalog if backend server is offline or slow
      setApiConnected(false);
    } finally {
      if (timer) window.clearTimeout(timer);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProducts();
  }, [refreshProducts]);

  const getProductById = useCallback(
    (id) => products.find((p) => p.id === id || p._id === id),
    [products]
  );

  const value = useMemo(
    () => ({ products, loading, apiConnected, getProductById, refreshProducts }),
    [products, loading, apiConnected, getProductById, refreshProducts]
  );

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>;
}

export function useProducts() {
  const ctx = useContext(ProductsContext);
  if (!ctx) throw new Error('useProducts must be used within ProductsProvider');
  return ctx;
}
