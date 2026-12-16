import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, Heart, ShoppingBag, User, Menu, X, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useProducts } from '../context/ProductsContext';
import { formatPrice } from '../data/products';
import { searchProducts } from '../utils/filters';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop', end: true },
  { to: '/category/Running', label: 'Categories' },
  { to: '/shop?new=true', label: 'New Arrivals' },
  { to: '/offers', label: 'Offers' },
];

const QUICK_SEARCH_TAGS = ['Jordan', 'Nike', 'Running', 'Basketball', 'Volt'];

export default function Navbar() {
  const { cartCount, setDrawerOpen } = useCart();
  const { count: wishCount } = useWishlist();
  const { isAuthenticated, user } = useAuth();
  const { products } = useProducts();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname, search]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!searchOpen && !menuOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [searchOpen, menuOpen]);

  const spotlightHits = useMemo(() => {
    if (!searchQuery.trim()) return products.slice(0, 4);
    return searchProducts(products, searchQuery).slice(0, 5);
  }, [products, searchQuery]);

  const isNavActive = (to, isDefaultActive) => {
    const isNewView = pathname === '/shop' && new URLSearchParams(search).get('new') === 'true';
    if (to === '/shop') return pathname === '/shop' && !isNewView;
    if (to === '/shop?new=true') return isNewView;
    if (to === '/category/Running') return pathname.startsWith('/category');
    return isDefaultActive;
  };

  const handleSpotlightSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    setSearchOpen(false);
  };

  return (
    <>
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="promo-bar">
          <span className="promo-bar__dot" aria-hidden="true" />
          <span>
            FREE DELIVERY ON ORDERS ₹1,999+ · USE CODE <strong>SUMMER50</strong> FOR 15% OFF · 30-DAY RETURNS
          </span>
        </div>
        <div className="navbar">
          <div className="container navbar__inner">
            <Link to="/" className="navbar__logo" aria-label="ShoeKart home">
              <span className="navbar__logo-mark" aria-hidden="true">
                SK
              </span>
              <b>
                Shoe<span>Kart</span>
              </b>
            </Link>

            <nav className="navbar__nav" aria-label="Main">
              {links.map(({ to, label, end }) => {
                const active =
                  to === '/shop'
                    ? pathname === '/shop' && new URLSearchParams(search).get('new') !== 'true'
                    : to === '/shop?new=true'
                      ? pathname === '/shop' && new URLSearchParams(search).get('new') === 'true'
                      : to === '/category/Running'
                        ? pathname.startsWith('/category')
                        : pathname === to;
                return (
                  <NavLink
                    key={label}
                    to={to}
                    end={end}
                    className={({ isActive }) => (isNavActive(to, isActive) ? 'active' : undefined)}
                  >
                    {active && (
                      <motion.span
                        layoutId="navbar-active-pill"
                        className="navbar__nav-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      />
                    )}
                    {label}
                  </NavLink>
                );
              })}
              {user?.role === 'admin' && (
                <NavLink to="/admin" className={({ isActive }) => (isActive ? 'active' : undefined)}>
                  {pathname === '/admin' && (
                    <motion.span
                      layoutId="navbar-active-pill"
                      className="navbar__nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  Admin
                </NavLink>
              )}
            </nav>

            <div className="navbar__actions">
              <button
                type="button"
                className="navbar__search-trigger"
                onClick={() => setSearchOpen(true)}
                aria-label="Search sneakers"
              >
                <Search size={16} />
                <span className="navbar__search-label">Search</span>
                <kbd className="navbar__search-kbd">⌘K</kbd>
              </button>

              <Link to="/wishlist" className="navbar__icon" aria-label="Wishlist">
                <Heart size={18} />
                <AnimatePresence>
                  {wishCount > 0 && (
                    <motion.span
                      key={wishCount}
                      className="navbar__badge"
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                    >
                      {wishCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Link>

              <button
                type="button"
                className="navbar__icon"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open cart"
              >
                <ShoppingBag size={18} />
                <AnimatePresence>
                  {cartCount > 0 && (
                    <motion.span
                      key={cartCount}
                      className="navbar__badge"
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                    >
                      {cartCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>

              <Link
                to={isAuthenticated ? '/profile' : '/login'}
                className="navbar__icon"
                aria-label="Account"
                title={isAuthenticated ? user?.name : 'Sign in'}
                style={
                  isAuthenticated
                    ? { background: 'var(--black)', color: 'var(--accent)', fontWeight: 800, fontSize: '0.8rem' }
                    : undefined
                }
              >
                {isAuthenticated && user?.name ? user.name[0].toUpperCase() : <User size={18} />}
              </Link>

              <button
                type="button"
                className="navbar__burger navbar__icon"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={menuOpen}
              >
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                className="navbar__mobile"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <nav className="container navbar__mobile-links" aria-label="Mobile menu">
                  {links.map(({ to, label }) => {
                    const active = isNavActive(to, pathname === to);
                    return (
                      <Link
                        key={label}
                        to={to}
                        className={active ? 'active' : undefined}
                        onClick={() => setMenuOpen(false)}
                      >
                        <span>{label}</span>
                        <ArrowRight size={15} style={{ opacity: 0.45 }} />
                      </Link>
                    );
                  })}
                  <Link
                    to="/cart"
                    className={pathname === '/cart' ? 'active' : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    <span>Cart ({cartCount})</span>
                    <ArrowRight size={15} style={{ opacity: 0.45 }} />
                  </Link>
                  {user?.role === 'admin' && (
                    <Link
                      to="/admin"
                      className={pathname === '/admin' ? 'active' : undefined}
                      onClick={() => setMenuOpen(false)}
                    >
                      <span>Admin Dashboard</span>
                      <ArrowRight size={15} style={{ opacity: 0.45 }} />
                    </Link>
                  )}
                </nav>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      <AnimatePresence>
        {searchOpen && (
          <motion.div
            className="search-spotlight__backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Search ShoeKart catalog"
            onClick={() => setSearchOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <motion.div
              className="search-spotlight__panel"
              onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <form
                onSubmit={handleSpotlightSubmit}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.95rem 1.15rem',
                }}
              >
                <Search size={20} color="var(--gray-400)" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search sneakers, brands, or categories..."
                  aria-label="Search sneakers"
                  style={{
                    flex: 1,
                    border: 'none',
                    outline: 'none',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                    background: 'transparent',
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={() => setSearchQuery('')}
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  className="navbar__icon"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                >
                  <X size={17} />
                </button>
              </form>

              <div
                style={{
                  padding: '0 1.15rem 0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Popular:
                </span>
                {QUICK_SEARCH_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      navigate(`/search?q=${encodeURIComponent(tag)}`);
                      setSearchOpen(false);
                    }}
                    className="filter-chip"
                    style={{ fontSize: '0.75rem', padding: '0.22rem 0.65rem' }}
                  >
                    {tag}
                  </button>
                ))}
              </div>

              <div className="search-spotlight__results">
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0.5rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  <span>{searchQuery.trim() ? 'Matching Pairs' : 'Trending Drops'}</span>
                  {searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={handleSpotlightSubmit}
                      style={{ border: 'none', background: 'none', color: 'var(--secondary)', fontWeight: 700, fontSize: '0.75rem', padding: 0 }}
                    >
                      View all results →
                    </button>
                  )}
                </div>

                {spotlightHits.length === 0 ? (
                  <p style={{ margin: '1rem 0', textAlign: 'center', color: 'var(--gray-600)', fontSize: '0.9rem' }}>
                    No sneakers matched &ldquo;{searchQuery}&rdquo;. Try Nike, Jordan, or Running.
                  </p>
                ) : (
                  spotlightHits.map((p) => (
                    <Link
                      key={p.id}
                      to={`/product/${p.id}`}
                      onClick={() => setSearchOpen(false)}
                      className="search-spotlight__hit"
                    >
                      <div className="search-spotlight__thumb">
                        <img src={p.images[0]} alt={p.name} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong style={{ display: 'block', fontSize: '0.92rem' }}>{p.name}</strong>
                        <span style={{ fontSize: '0.78rem', color: 'var(--gray-600)' }}>
                          {p.brand} · {p.category}
                        </span>
                      </div>
                      <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem' }}>
                        {formatPrice(p.price)}
                      </strong>
                    </Link>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
