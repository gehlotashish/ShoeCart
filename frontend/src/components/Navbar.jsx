import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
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

  const isNavActive = (to, isDefaultActive) => {
    const isNewView = pathname === '/shop' && new URLSearchParams(search).get('new') === 'true';
    if (to === '/shop') return pathname === '/shop' && !isNewView;
    if (to === '/shop?new=true') return isNewView;
    return isDefaultActive;
  };

  return (
    <header className="site-header">
      <div className="promo-bar">
        FREE DELIVERY ON ORDERS ₹1,999+ · USE CODE <strong>SUMMER50</strong> FOR 15% OFF · 30-DAY RETURNS
      </div>
      <div className="navbar">
        <div className="container navbar__inner">
          <Link to="/" className="navbar__logo" aria-label="ShoeKart home">
            <b>S</b>hoe<b>K</b><span>art</span>
          </Link>

          <nav className="navbar__nav" aria-label="Main">
            {links.map(({ to, label, end }) => (
              <NavLink
                key={label}
                to={to}
                end={end}
                className={({ isActive }) => (isNavActive(to, isActive) ? 'active' : undefined)}
              >
                {label}
              </NavLink>
            ))}
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={({ isActive }) => (isActive ? 'active' : undefined)}>
                Admin
              </NavLink>
            )}
          </nav>

          <div className="navbar__actions">
            {searchOpen ? (
              <SearchBar onClose={() => setSearchOpen(false)} compact />
            ) : (
              <button
                type="button"
                className="navbar__icon"
                onClick={() => setSearchOpen(true)}
                aria-label="Search"
              >
                <Search size={18} />
              </button>
            )}
            <Link to="/wishlist" className="navbar__icon" aria-label="Wishlist">
              <Heart size={18} />
              {wishCount > 0 && <span className="navbar__badge">{wishCount}</span>}
            </Link>
            <button
              type="button"
              className="navbar__icon"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open cart"
            >
              <ShoppingBag size={18} />
              {cartCount > 0 && <span className="navbar__badge">{cartCount}</span>}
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

        {menuOpen && (
          <div className="navbar__mobile">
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
          </div>
        )}
      </div>
    </header>
  );
}
