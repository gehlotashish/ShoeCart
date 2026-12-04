import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Package, FileText, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProducts } from '../context/ProductsContext';
import { useToast } from '../context/ToastContext';
import { formatPrice } from '../data/products';
import { apiRequest } from '../utils/api';
import InvoiceModal from '../components/InvoiceModal';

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
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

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
            marginBottom: '2rem',
          }}
        >
          <div>
            <h1 className="section-title" style={{ margin: 0 }}>
              Hello, {user.name}
            </h1>
            <p className="section-sub" style={{ margin: 0 }}>
              {user.email}
            </p>
          </div>
          <button type="button" className="btn btn-outline" onClick={handleLogout}>
            <LogOut size={16} /> Logout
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
          <form className="form-page" style={{ maxWidth: '100%', margin: 0 }} onSubmit={handleSave}>
            <h2 style={{ marginTop: 0 }}>Account Details</h2>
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

          <div>
            <h2 style={{ marginTop: 0 }}>Order History</h2>
            {loadingOrders ? (
              <p style={{ color: 'var(--gray-600)' }}>Loading orders...</p>
            ) : orders.length === 0 ? (
              <div
                style={{
                  background: 'var(--gray-100)',
                  padding: '2rem',
                  borderRadius: 'var(--radius-lg)',
                  textAlign: 'center',
                }}
              >
                <Package size={36} style={{ margin: '0 auto 0.75rem', color: 'var(--gray-400)' }} />
                <p style={{ margin: '0 0 1rem', color: 'var(--gray-600)' }}>
                  You haven&apos;t placed any orders yet.
                </p>
                <Link to="/shop" className="btn btn-primary">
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
                      style={{
                        background: '#fff',
                        border: '1px solid var(--gray-200)',
                        boxShadow: 'var(--shadow)',
                        borderRadius: 'var(--radius-lg)',
                        padding: '1.25rem',
                      }}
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
                        <strong>{order.orderId}</strong>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <span
                            style={{
                              background:
                                order.status === 'Cancelled' ? '#fee2e2' : 'var(--accent)',
                              color: order.status === 'Cancelled' ? '#b91c1c' : 'var(--black)',
                              padding: '0.2rem 0.6rem',
                              borderRadius: 999,
                              fontSize: '0.75rem',
                              fontWeight: 700,
                            }}
                          >
                            {order.status}
                          </span>
                          <span
                            style={{
                              background: 'var(--gray-100)',
                              padding: '0.2rem 0.6rem',
                              borderRadius: 999,
                              fontSize: '0.75rem',
                              fontWeight: 700,
                            }}
                          >
                            {order.payment} · {order.paymentStatus || 'COD'}
                          </span>
                        </div>
                      </div>
                      <p style={{ margin: '0 0 0.5rem', fontSize: '0.85rem', color: 'var(--gray-600)' }}>
                        {new Date(order.createdAt).toLocaleDateString()} · {order.address}
                      </p>
                      <p style={{ margin: '0 0 0.9rem', fontWeight: 700 }}>
                        {order.items.length} {order.items.length === 1 ? 'item' : 'items'} — Total:{' '}
                        {formatPrice(order.total)}
                      </p>

                      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ padding: '0.4rem 0.9rem', fontSize: '0.82rem' }}
                          onClick={() => setInvoiceOrder(order)}
                        >
                          <FileText size={14} /> Invoice
                        </button>
                        {canCancel && (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ padding: '0.4rem 0.9rem', fontSize: '0.82rem' }}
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
