import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { loadJSON, saveJSON } from '../utils/storage';
import { apiRequest } from '../utils/api';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);
const STORAGE_KEY = 'shoekart_wishlist';

export function WishlistProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [ids, setIds] = useState(() => loadJSON(STORAGE_KEY, []));
  const syncedUserRef = useRef(null);

  useEffect(() => {
    saveJSON(STORAGE_KEY, ids);
  }, [ids]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      syncedUserRef.current = null;
      return;
    }
    if (syncedUserRef.current === user.id) return;

    let cancelled = false;
    (async () => {
      try {
        const data = await apiRequest('/api/wishlist');
        if (cancelled) return;
        const remote = data.ids || [];
        const local = loadJSON(STORAGE_KEY, []);
        const merged = [...new Set([...remote, ...local])];
        syncedUserRef.current = user.id;
        setIds(merged);
        if (local.length) {
          await apiRequest('/api/wishlist', { method: 'PUT', body: { ids: merged } });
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
    apiRequest('/api/wishlist', { method: 'PUT', body: { ids } }).catch(() => {});
  }, [ids, isAuthenticated, user?.id]);

  const toggleWishlist = useCallback((productId) => {
    setIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  }, []);

  const isWishlisted = useCallback((productId) => ids.includes(productId), [ids]);

  const removeFromWishlist = useCallback((productId) => {
    setIds((prev) => prev.filter((id) => id !== productId));
  }, []);

  const count = ids.length;

  const value = useMemo(
    () => ({
      ids,
      count,
      toggleWishlist,
      isWishlisted,
      removeFromWishlist,
    }),
    [ids, count, toggleWishlist, isWishlisted, removeFromWishlist]
  );

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
