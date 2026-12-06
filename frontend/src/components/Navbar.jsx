import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, Heart, ShoppingBag, User, Menu, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import SearchBar from './SearchBar';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop', end: true },
  { to: '/category/Running', label: 'Categories' },
  { to: '/shop?new=true', label: 'New Arrivals' },
  { to: '/offers', label: 'Offers' },
];

export default function Navbar() {
  const { cartCount, setDrawerOpen } = useCart();
  const { count: wishCount } = useWishlist();
  const { isAuthenticated, user } = useAuth();
  const { pathname, search } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isNavActive = (to, isDefaultActive) => {
    const isNewView = pathname === '/shop' && new URLSearchParams(search).get('new') === 'true';
    if (to === '/shop') return pathname === '/shop' && !isNewView;
    if (to === '/shop?new=true') return isNewView;
    return isDefaultActive;
  };

  return (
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
            <b>S</b>hoe<b>K</b><span>art</span>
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
            <AnimatePresence mode="wait" initial={false}>
              {searchOpen ? (
                <motion.div
                  key="search-open"
                  initial={{ opacity: 0, width: 42 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  exit={{ opacity: 0, width: 42 }}
                  transition={{ duration: 0.2 }}
                >
                  <SearchBar onClose={() => setSearchOpen(false)} compact />
                </motion.div>
              ) : (
                <motion.button
                  key="search-btn"
                  type="button"
                  className="navbar__icon"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Search"
                  whileTap={{ scale: 0.92 }}
                >
                  <Search size={18} />
                </motion.button>
              )}
            </AnimatePresence>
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
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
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
                {links.map(({ to, label }) => (
                  <Link key={label} to={to} onClick={() => setMenuOpen(false)}>
                    {label}
                  </Link>
                ))}
                <Link to="/cart" onClick={() => setMenuOpen(false)}>
                  Cart ({cartCount})
                </Link>
                {user?.role === 'admin' && (
                  <Link to="/admin" onClick={() => setMenuOpen(false)}>
                    Admin Dashboard
                  </Link>
                )}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
