import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Package, FileText, XCircle, MapPin, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProducts } from '../context/ProductsContext';
import { useToast } from '../context/ToastContext';
import { formatPrice } from '../data/products';
import { apiRequest } from '../utils/api';
import InvoiceModal from '../components/InvoiceModal';

function getOrderStatusClass(status = '') {
  const s = status.toLowerCase();
  if (s === 'cancelled') return 'status-pill--cancelled';
  if (s === 'delivered') return 'status-pill--delivered';
  if (s === 'shipped') return 'status-pill--shipped';
  if (s === 'processing') return 'status-pill--processing';
  return 'status-pill--confirmed';
}

/**
 * User profile and order history page with order cancellation and printable invoices.
 */
export default function Profile() {
  const { user, isAuthenticated, updateProfile, logout } = useAuth();
  const { refreshProducts } = useProducts();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);
  const [newAddr, setNewAddr] = useState({ label: 'Home', street: '', city: '', pincode: '', phone: '' });
  const [savingAddr, setSavingAddr] = useState(false);
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const addresses = user?.addresses || [];

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
  }, [user]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    setLoadingOrders(true);
    apiRequest('/api/orders/my')
      .then((data) => {
        if (!cancelled) setOrders(data.orders || []);
      })
      .catch(() => {
        if (!cancelled) setOrders([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingOrders(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <main className="page">
        <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
          <h1 className="section-title">Sign In Required</h1>
          <p className="section-sub">Log in to manage your profile and track your orders.</p>
          <Link to="/login" className="btn btn-primary">
            Go to Login
          </Link>
        </div>
      </main>
    );
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateProfile({ name: name.trim(), phone: phone.trim() });
    setSaving(false);
    if (res.ok) showToast('Profile updated');
    else showToast(res.message || 'Could not update profile', 'error');
  };

  const persistAddresses = async (nextList, msg) => {
    setSavingAddr(true);
    const res = await updateProfile({ addresses: nextList });
    setSavingAddr(false);
    if (res.ok) showToast(msg);
    else showToast(res.message || 'Could not update addresses', 'error');
    return res;
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    if (!newAddr.street.trim() || !newAddr.city.trim()) return;
    const next = [
      ...addresses,
      {
        label: newAddr.label.trim() || 'Home',
        street: newAddr.street.trim(),
        city: newAddr.city.trim(),
        pincode: newAddr.pincode.trim(),
        phone: newAddr.phone.trim() || phone.trim(),
        isDefault: addresses.length === 0,
      },
    ];
    const res = await persistAddresses(next, 'Shipping address saved');
    if (res.ok) {
      setNewAddr({ label: 'Home', street: '', city: '', pincode: '', phone: '' });
    }
  };

  const handleSetDefaultAddress = (idx) => {
    const next = addresses.map((addr, i) => ({ ...addr, isDefault: i === idx }));
    persistAddresses(next, 'Default address updated');
  };

  const handleDeleteAddress = (idx) => {
    const next = addresses.filter((_, i) => i !== idx);
    persistAddresses(next, 'Address removed');
  };

  const handleLogout = () => {
    logout();
    showToast('Logged out');
    navigate('/');
  };

  const handleCancelOrder = async (orderId) => {
    setCancellingId(orderId);
    try {
      const data = await apiRequest(`/api/orders/${orderId}/cancel`, { method: 'PATCH' });
      setOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? data.order : o))
      );
      refreshProducts();
      showToast(`Order ${orderId} cancelled and stock restored`);
    } catch (err) {
      showToast(err.message || 'Could not cancel order', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <main className="page">
      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            paddingBottom: '1.5rem',
            marginBottom: '2rem',
            borderBottom: '1px solid var(--gray-200)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div
              aria-hidden="true"
              style={{
                width: 52,
                height: 52,
                borderRadius: 16,
                background: 'var(--black)',
                color: 'var(--accent)',
                fontFamily: 'var(--font-display)',
                fontSize: '1.35rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 'var(--shadow-xs)',
              }}
            >
              {(user.name || 'U')[0].toUpperCase()}
            </div>
            <div>
              <h1 className="section-title" style={{ margin: 0 }}>
                Hello, {user.name}
              </h1>
              <p className="section-sub" style={{ margin: 0 }}>
                {user.email}
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
            <LogOut size={15} /> Logout
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '2rem',
            alignItems: 'start',
          }}
        >
          <div style={{ display: 'grid', gap: '1.5rem' }}>
            <form className="form-page" style={{ maxWidth: '100%', margin: 0 }} onSubmit={handleSave}>
              <h2 style={{ marginTop: 0, fontFamily: 'var(--font-display)' }}>Account Details</h2>
              <label htmlFor="prof-name">Full Name</label>
              <input id="prof-name" required value={name} onChange={(e) => setName(e.target.value)} />

              <label htmlFor="prof-email">Email</label>
              <input id="prof-email" value={user.email} disabled />

              <label htmlFor="prof-phone">Phone</label>
              <input id="prof-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>

            <div className="form-page" style={{ maxWidth: '100%', margin: 0 }}>
              <h2 style={{ marginTop: 0, fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={18} /> Saved Addresses
              </h2>

              {addresses.length > 0 ? (
                <div style={{ display: 'grid', gap: '0.65rem', marginBottom: '1rem' }}>
                  {addresses.map((addr, idx) => (
                    <div
                      key={addr._id || idx}
                      style={{
                        padding: '0.85rem',
                        borderRadius: 'var(--radius)',
                        border: addr.isDefault ? '2px solid var(--black)' : '1px solid var(--gray-200)',
                        background: 'var(--gray-50)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                        alignItems: 'flex-start',
                      }}
                    >
                      <div style={{ fontSize: '0.88rem' }}>
                        <strong>{addr.label || 'Home'}</strong>{' '}
                        {addr.isDefault && (
                          <span className="status-pill status-pill--confirmed">Default</span>
                        )}
                        <p style={{ margin: '0.25rem 0 0', color: 'var(--gray-600)' }}>
                          {addr.street}, {addr.city} {addr.pincode}
                        </p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        {!addr.isDefault && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={savingAddr}
                            onClick={() => handleSetDefaultAddress(idx)}
                            style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
                          >
                            Set Default
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(idx)}
                          disabled={savingAddr}
                          aria-label={`Remove ${addr.label || 'address'}`}
                          style={{ border: 'none', background: 'none', color: 'var(--secondary)', padding: 4 }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ margin: '0 0 1rem', fontSize: '0.88rem', color: 'var(--gray-600)' }}>
                  Save a delivery address for one-click checkout.
                </p>
              )}

              <form onSubmit={handleAddAddress}>
                <label htmlFor="addr-label">Label</label>
                <input
                  id="addr-label"
                  value={newAddr.label}
                  onChange={(e) => setNewAddr((p) => ({ ...p, label: e.target.value }))}
                  placeholder="Home / Work"
                />
                <label htmlFor="addr-street">Street Address *</label>
                <input
                  id="addr-street"
                  required
                  value={newAddr.street}
                  onChange={(e) => setNewAddr((p) => ({ ...p, street: e.target.value }))}
                  placeholder="12 MG Road, Indiranagar"
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label htmlFor="addr-city">City *</label>
                    <input
                      id="addr-city"
                      required
                      value={newAddr.city}
                      onChange={(e) => setNewAddr((p) => ({ ...p, city: e.target.value }))}
                      placeholder="Bengaluru"
                    />
                  </div>
                  <div>
                    <label htmlFor="addr-pin">PIN Code</label>
                    <input
                      id="addr-pin"
                      value={newAddr.pincode}
                      onChange={(e) => setNewAddr((p) => ({ ...p, pincode: e.target.value }))}
                      placeholder="560001"
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-outline" style={{ width: '100%' }} disabled={savingAddr}>
                  <Plus size={15} /> {savingAddr ? 'Saving...' : 'Add Address'}
                </button>
              </form>
            </div>
          </div>

          <div>
            <h2 style={{ marginTop: 0, fontFamily: 'var(--font-display)' }}>Order History</h2>
            {loadingOrders ? (
              <p style={{ color: 'var(--gray-600)' }}>Loading orders...</p>
            ) : orders.length === 0 ? (
              <div
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--gray-200)',
                  padding: '2.5rem',
                  borderRadius: 'var(--radius-lg)',
                  textAlign: 'center',
                }}
              >
                <Package size={36} style={{ margin: '0 auto 0.75rem', color: 'var(--gray-400)' }} />
                <p style={{ margin: '0 0 1rem', color: 'var(--gray-600)' }}>
                  You haven&apos;t placed any orders yet.
                </p>
                <Link to="/shop" className="btn btn-primary btn-sm">
                  Start Shopping
                </Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {orders.map((order) => {
                  const canCancel = ['Confirmed', 'Processing'].includes(order.status);
                  return (
                    <div
                      key={order.orderId || order._id}
                      className="premium-card"
                      style={{ padding: '1.25rem' }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '0.5rem',
                          marginBottom: '0.5rem',
                        }}
                      >
                        <strong style={{ fontFamily: 'var(--font-display)' }}>{order.orderId}</strong>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <span className={`status-pill ${getOrderStatusClass(order.status)}`}>
                            {order.status}
                          </span>
                          <span className="status-pill status-pill--neutral">
                            {order.payment} · {order.paymentStatus || 'COD'}
                          </span>
                        </div>
                      </div>
                      <p style={{ margin: '0 0 0.5rem', fontSize: '0.85rem', color: 'var(--gray-600)' }}>
                        {new Date(order.createdAt).toLocaleDateString()} · {order.address}
                      </p>
                      <p style={{ margin: '0 0 0.9rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
                        {order.items.length} {order.items.length === 1 ? 'item' : 'items'} — Total:{' '}
                        {formatPrice(order.total)}
                      </p>

                      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setInvoiceOrder(order)}
                        >
                          <FileText size={14} /> Invoice
                        </button>
                        {canCancel && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={cancellingId === order.orderId}
                            onClick={() => handleCancelOrder(order.orderId)}
                          >
                            <XCircle size={14} />{' '}
                            {cancellingId === order.orderId ? 'Cancelling...' : 'Cancel Order'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </main>
  );
}
