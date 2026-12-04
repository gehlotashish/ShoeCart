import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { products as fallbackProducts } from '../data/products';
import { apiRequest } from '../utils/api';

const ProductsContext = createContext(null);

export function ProductsProvider({ children }) {
  const [products, setProducts] = useState(fallbackProducts);
  const [loading, setLoading] = useState(true);
  const [apiConnected, setApiConnected] = useState(false);

  const refreshProducts = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiRequest('/api/products');
      if (Array.isArray(data.products) && data.products.length > 0) {
        setProducts(data.products);
        setApiConnected(true);
      }
    } catch {
      // Keep static fallback catalog if backend server is offline
      setApiConnected(false);
    } finally {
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
