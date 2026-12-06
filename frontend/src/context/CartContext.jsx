import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { loadJSON, saveJSON } from '../utils/storage';
import { apiRequest } from '../utils/api';
import { evaluatePromo } from '../utils/promos';
import { computeAddToCart, getAvailableStockForProduct } from '../utils/cartHelpers';
import { useAuth } from './AuthContext';
import { useProducts } from './ProductsContext';

const CartContext = createContext(null);
const STORAGE_KEY = 'shoekart_cart';
const PROMO_KEY = 'shoekart_promo';

function mergeCartItems(localItems, remoteItems) {
  const map = new Map();
  for (const item of remoteItems) {
    map.set(item.key, { ...item });
  }
  for (const item of localItems) {
    const existing = map.get(item.key);
    if (existing) {
      map.set(item.key, { ...existing, quantity: existing.quantity + item.quantity });
    } else {
      map.set(item.key, { ...item });
    }
  }
  return Array.from(map.values());
}

export function CartProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const { getProductById } = useProducts();
  const [items, setItems] = useState(() => loadJSON(STORAGE_KEY, []));
  const [promoCode, setPromoCode] = useState(() => loadJSON(PROMO_KEY, ''));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const syncedUserRef = useRef(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    saveJSON(STORAGE_KEY, items);
  }, [items]);

  useEffect(() => {
    saveJSON(PROMO_KEY, promoCode);
  }, [promoCode]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      syncedUserRef.current = null;
      return;
    }
    if (syncedUserRef.current === user.id) return;

    let cancelled = false;
    (async () => {
      try {
        const data = await apiRequest('/api/cart');
        if (cancelled) return;
        const remote = data.items || [];
        const local = loadJSON(STORAGE_KEY, []);
        const merged = local.length ? mergeCartItems(local, remote) : remote;
        syncedUserRef.current = user.id;
        setItems(merged);
        if (local.length) {
          await apiRequest('/api/cart', { method: 'PUT', body: { items: merged } });
        }
      } catch {
        syncedUserRef.current = user.id;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id || syncedUserRef.current !== user.id) return;
    apiRequest('/api/cart', { method: 'PUT', body: { items } }).catch(() => {});
  }, [items, isAuthenticated, user?.id]);

  const addToCart = useCallback(
    (product, size, color, quantity = 1) => {
      const liveProd = getProductById(product.id) || product;
      const result = computeAddToCart(itemsRef.current, liveProd, size, color, quantity);
      if (result.ok) {
        itemsRef.current = result.items;
        setItems(result.items);
      }
      return result;
    },
    [getProductById]
  );

  const removeFromCart = useCallback((key) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const updateQuantity = useCallback(
    (key, quantity) => {
      if (quantity < 1) return { ok: false, quantity: 1 };
      const target = itemsRef.current.find((i) => i.key === key);
      if (!target) return { ok: false, quantity };

      const liveProd = getProductById(target.productId);
      const maxForItem = liveProd
        ? Math.max(1, getAvailableStockForProduct(itemsRef.current, target.productId, liveProd.stock, key))
        : Infinity;
      const clampedQty = Math.min(Math.max(1, Number(quantity) || 1), maxForItem);

      setItems((prev) =>
        prev.map((i) => (i.key === key ? { ...i, quantity: clampedQty } : i))
      );
      return { ok: clampedQty === quantity, quantity: clampedQty, max: maxForItem };
    },
    [getProductById]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    setPromoCode('');
  }, []);

  const cartCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [items]
  );

  const discount = useMemo(
    () =>
      items.reduce(
        (sum, i) => sum + Math.max(0, (i.oldPrice - i.price) * i.quantity),
        0
      ),
    [items]
  );

  const promoResult = useMemo(() => evaluatePromo(promoCode, subtotal), [promoCode, subtotal]);

  const applyPromo = useCallback(
    (code) => {
      const result = evaluatePromo(code, subtotal);
      if (result.valid) {
        setPromoCode(result.code);
      }
      return result;
    },
    [subtotal]
  );

  const clearPromo = useCallback(() => setPromoCode(''), []);

  const promoDiscount = promoResult.valid ? promoResult.promoDiscount : 0;
  const deliveryCharge = promoResult.deliveryCharge;
  const total = Math.max(0, subtotal - promoDiscount + deliveryCharge);

  const value = {
    items,
    cartCount,
    subtotal,
    discount,
    promoCode: promoResult.valid ? promoResult.code : '',
    promoDiscount,
    promoMessage: promoResult.message,
    deliveryCharge,
    total,
    drawerOpen,
    setDrawerOpen,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    applyPromo,
    clearPromo,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
