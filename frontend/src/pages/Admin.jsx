import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  ShoppingBag,
  Users,
  MessageSquare,
  IndianRupee,
  Trash2,
  Plus,
  Pencil,
  Upload,
  X,
} from 'lucide-react';
import { BRANDS, CATEGORIES, formatPrice } from '../data/products';
import { useAuth } from '../context/AuthContext';
import { useProducts } from '../context/ProductsContext';
import { useToast } from '../context/ToastContext';
import { apiRequest, apiUpload } from '../utils/api';

const ORDER_STATUSES = ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

const EMPTY_PRODUCT = {
  name: '',
  brand: BRANDS[0],
  category: CATEGORIES[0],
  price: 1499,
  oldPrice: 1999,
  stock: 25,
  description: '',
  image: '/images/future-alpha-volt.jpg',
  model3d: '/models/sneaker-volt.glb',
  newArrival: true,
  featured: false,
};

/**
 * Admin dashboard with product create/edit/media upload, order status management, and messages.
 */
export default function Admin() {
  const { user, isAuthenticated } = useAuth();
  const { products, refreshProducts } = useProducts();
  const { showToast } = useToast();

  const [tab, setTab] = useState('products');
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [messages, setMessages] = useState([]);
  const [newProd, setNewProd] = useState(EMPTY_PRODUCT);
  const [editing, setEditing] = useState(null);
  const [uploading, setUploading] = useState(false);

  const isAdmin = isAuthenticated && user?.role === 'admin';

  const loadAdminData = async () => {
    try {
      const [s, o, m] = await Promise.all([
        apiRequest('/api/admin/stats'),
        apiRequest('/api/admin/orders'),
        apiRequest('/api/admin/messages'),
      ]);
      setStats(s.stats);
      setOrders(o.orders || []);
      setMessages(m.messages || []);
    } catch (err) {
      showToast(err.message || 'Failed to load admin data', 'error');
    }
  };

  useEffect(() => {
    if (isAdmin) loadAdminData();
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <main className="page">
        <div className="container" style={{ padding: '4rem 0', textAlign: 'center', maxWidth: 520 }}>
          <h1 className="section-title">Admin Access Required</h1>
          <p className="section-sub">
            Sign in with an admin account to manage products, orders, and support messages.
          </p>
          <p style={{ fontSize: '0.88rem', color: 'var(--gray-600)', marginBottom: '1.5rem' }}>
            Demo Admin: <strong>admin@shoekart.in</strong> / <strong>Admin@123</strong>
          </p>
          <Link to="/login" className="btn btn-primary">
            Go to Login
          </Link>
        </div>
      </main>
    );
  }

  const handleFileUpload = async (file, onSuccess) => {
    if (!file) return;
    setUploading(true);
    try {
      const data = await apiUpload('/api/admin/upload', file);
      onSuccess(data.url);
      showToast('File uploaded!');
    } catch (err) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/products', {
        method: 'POST',
        body: {
          ...newProd,
          images: [newProd.image || '/images/future-alpha-volt.jpg'],
          model3d: newProd.model3d || null,
        },
      });
      showToast('Product created!');
      setNewProd(EMPTY_PRODUCT);
      await Promise.all([refreshProducts(), loadAdminData()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await apiRequest(`/api/admin/products/${editing.id}`, {
        method: 'PUT',
        body: {
          name: editing.name,
          brand: editing.brand,
          category: editing.category,
          price: Number(editing.price),
          oldPrice: Number(editing.oldPrice),
          stock: Math.max(0, Number(editing.stock) || 0),
          description: editing.description,
          images: [editing.image || '/images/future-alpha-volt.jpg'],
          model3d: editing.model3d || null,
          featured: Boolean(editing.featured),
          newArrival: Boolean(editing.newArrival),
        },
      });
      setEditing(null);
      await Promise.all([refreshProducts(), loadAdminData()]);
      showToast('Product updated!');
    } catch (err) {
      showToast(err.message || 'Could not update product', 'error');
    }
  };

  const handleUpdateStock = async (id, stock) => {
    try {
      await apiRequest(`/api/admin/products/${id}`, {
        method: 'PUT',
        body: { stock: Math.max(0, Number(stock) || 0) },
      });
      await Promise.all([refreshProducts(), loadAdminData()]);
      showToast('Stock updated');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteProduct = async (id, name) => {
    try {
      await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE' });
      await Promise.all([refreshProducts(), loadAdminData()]);
      showToast(`${name} deleted`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleOrderStatus = async (orderId, status) => {
    try {
      await apiRequest(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: { status },
      });
      setOrders((prev) => prev.map((o) => (o.orderId === orderId ? { ...o, status } : o)));
      showToast(`Order ${orderId} → ${status}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const cards = [
    { label: 'Products', value: stats?.products ?? products.length, icon: ShoppingBag },
    { label: 'Orders', value: stats?.orders ?? orders.length, icon: Package },
    { label: 'Users', value: stats?.users ?? 0, icon: Users },
    { label: 'Messages', value: stats?.messages ?? messages.length, icon: MessageSquare },
    { label: 'Revenue', value: formatPrice(stats?.revenue ?? 0), icon: IndianRupee },
  ];

  return (
    <main className="page">
      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <h1 className="section-title">Admin Dashboard</h1>
        <p className="section-sub">Manage inventory, media uploads, orders, and customer messages</p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '1rem',
            marginBottom: '2rem',
          }}
        >
          {cards.map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              style={{
                background: 'var(--gray-50)',
                border: '1px solid var(--gray-200)',
                borderRadius: 'var(--radius-lg)',
                padding: '1.15rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--gray-600)' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>{label}</span>
                <Icon size={18} />
              </div>
              <strong style={{ fontSize: '1.5rem', display: 'block', marginTop: '0.4rem' }}>
                {value}
              </strong>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '1.75rem', flexWrap: 'wrap' }}>
          {[
            { key: 'products', label: `Products (${products.length})` },
            { key: 'orders', label: `Orders (${orders.length})` },
            { key: 'messages', label: `Messages (${messages.length})` },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              className={tab === t.key ? 'btn btn-primary' : 'btn btn-outline'}
              onClick={() => setTab(t.key)}
              style={{ padding: '0.5rem 1.1rem', fontSize: '0.88rem' }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'products' && (
          <div style={{ display: 'grid', gap: '2rem' }}>
            <form
              className="form-page"
              style={{ maxWidth: '100%', margin: 0 }}
              onSubmit={handleCreateProduct}
            >
              <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Plus size={18} /> Add New Product
              </h2>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '1rem',
                }}
              >
                <div>
                  <label htmlFor="ap-name">Name</label>
                  <input
                    id="ap-name"
                    required
                    value={newProd.name}
                    onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                    placeholder="Air Max Pulse"
                  />
                </div>
                <div>
                  <label htmlFor="ap-brand">Brand</label>
                  <select
                    id="ap-brand"
                    value={newProd.brand}
                    onChange={(e) => setNewProd({ ...newProd, brand: e.target.value })}
                  >
                    {BRANDS.map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ap-cat">Category</label>
                  <select
                    id="ap-cat"
                    value={newProd.category}
                    onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ap-price">Price (₹)</label>
                  <input
                    id="ap-price"
                    type="number"
                    required
                    value={newProd.price}
                    onChange={(e) => setNewProd({ ...newProd, price: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label htmlFor="ap-old">MRP (₹)</label>
                  <input
                    id="ap-old"
                    type="number"
                    value={newProd.oldPrice}
                    onChange={(e) => setNewProd({ ...newProd, oldPrice: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label htmlFor="ap-stock">Stock</label>
                  <input
                    id="ap-stock"
                    type="number"
                    value={newProd.stock}
                    onChange={(e) => setNewProd({ ...newProd, stock: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '1rem',
                }}
              >
                <div>
                  <label htmlFor="ap-image">Product Image URL or Upload</label>
                  <input
                    id="ap-image"
                    value={newProd.image}
                    onChange={(e) => setNewProd({ ...newProd, image: e.target.value })}
                  />
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: 'var(--secondary)' }}>
                    <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload Image (.png/.jpg/.webp)'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      style={{ display: 'none' }}
                      onChange={(e) =>
                        handleFileUpload(e.target.files?.[0], (url) =>
                          setNewProd((prev) => ({ ...prev, image: url }))
                        )
                      }
                    />
                  </label>
                </div>

                <div>
                  <label htmlFor="ap-glb">3D Model (.glb) URL or Upload</label>
                  <input
                    id="ap-glb"
                    value={newProd.model3d}
                    onChange={(e) => setNewProd({ ...newProd, model3d: e.target.value })}
                  />
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: 'var(--secondary)' }}>
                    <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload 3D Model (.glb)'}
                    <input
                      type="file"
                      accept=".glb"
                      style={{ display: 'none' }}
                      onChange={(e) =>
                        handleFileUpload(e.target.files?.[0], (url) =>
                          setNewProd((prev) => ({ ...prev, model3d: url }))
                        )
                      }
                    />
                  </label>
                </div>
              </div>

              <label htmlFor="ap-desc" style={{ marginTop: '0.75rem' }}>Description</label>
              <input
                id="ap-desc"
                value={newProd.description}
                onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                placeholder="Lightweight cushioning and responsive grip."
              />
              <button type="submit" className="btn btn-primary" disabled={uploading}>
                Add Product
              </button>
            </form>

            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {products.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '1rem',
                    padding: '1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: 'var(--radius)',
                    background: '#fff',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                    <img
                      src={p.images?.[0] || '/images/future-alpha-volt.jpg'}
                      alt={p.name}
                      width={48}
                      height={48}
                      style={{ objectFit: 'contain', background: 'var(--gray-100)', borderRadius: 8, padding: 4 }}
                    />
                    <div>
                      <strong>{p.name}</strong>
                      <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--gray-600)' }}>
                        {p.brand} · {p.category} · {formatPrice(p.price)}
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                      Stock:{' '}
                      <input
                        type="number"
                        defaultValue={p.stock}
                        onBlur={(e) => {
                          if (Number(e.target.value) !== p.stock) {
                            handleUpdateStock(p.id, e.target.value);
                          }
                        }}
                        style={{
                          width: 72,
                          padding: '0.3rem 0.5rem',
                          borderRadius: 8,
                          border: '1px solid var(--gray-300)',
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...p,
                          image: p.images?.[0] || '/images/future-alpha-volt.jpg',
                          model3d: p.model3d || '',
                        })
                      }
                      aria-label={`Edit ${p.name}`}
                      style={{ border: 'none', background: 'none', color: 'var(--black)' }}
                    >
                      <Pencil size={17} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id, p.name)}
                      aria-label={`Delete ${p.name}`}
                      style={{ border: 'none', background: 'none', color: 'var(--secondary)' }}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div style={{ display: 'grid', gap: '1rem' }}>
            {orders.length === 0 ? (
              <p style={{ color: 'var(--gray-600)' }}>No orders placed yet.</p>
            ) : (
              orders.map((order) => (
                <div
                  key={order.orderId}
                  style={{
                    padding: '1.25rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--gray-200)',
                    background: '#fff',
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '1rem',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <strong>{order.orderId}</strong> · {order.customer?.name} ({order.customer?.email})
                    <p style={{ margin: '0.25rem 0', fontSize: '0.85rem', color: 'var(--gray-600)' }}>
                      {order.address} · {order.payment} · {formatPrice(order.total)}
                    </p>
                  </div>
                  <select
                    aria-label={`Status for ${order.orderId}`}
                    value={order.status}
                    onChange={(e) => handleOrderStatus(order.orderId, e.target.value)}
                    style={{
                      padding: '0.45rem 0.85rem',
                      borderRadius: 'var(--radius)',
                      border: '1.5px solid var(--gray-300)',
                      fontWeight: 700,
                    }}
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'messages' && (
          <div style={{ display: 'grid', gap: '1rem' }}>
            {messages.length === 0 ? (
              <p style={{ color: 'var(--gray-600)' }}>No contact messages yet.</p>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg._id}
                  style={{
                    padding: '1.25rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--gray-200)',
                    background: '#fff',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <strong>{msg.subject}</strong>
                    <span style={{ fontSize: '0.8rem', color: 'var(--gray-600)' }}>
                      {new Date(msg.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p style={{ margin: '0.3rem 0', fontSize: '0.85rem', color: 'var(--gray-600)' }}>
                    From: {msg.name} ({msg.email})
                  </p>
                  <p style={{ margin: '0.5rem 0 0' }}>{msg.message}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Product"
          onClick={() => setEditing(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2600,
            background: 'rgba(0,0,0,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <form
            className="form-page"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveEdit}
            style={{
              maxWidth: 560,
              width: '100%',
              margin: 0,
              maxHeight: '90vh',
              overflow: 'auto',
              position: 'relative',
            }}
          >
            <button
              type="button"
              className="navbar__icon"
              onClick={() => setEditing(null)}
              aria-label="Close edit modal"
              style={{ position: 'absolute', top: 14, right: 14 }}
            >
              <X size={18} />
            </button>
            <h2 style={{ marginTop: 0 }}>Edit Product</h2>

            <label htmlFor="ed-name">Name</label>
            <input
              id="ed-name"
              required
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label htmlFor="ed-brand">Brand</label>
                <select
                  id="ed-brand"
                  value={editing.brand}
                  onChange={(e) => setEditing({ ...editing, brand: e.target.value })}
                >
                  {BRANDS.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ed-cat">Category</label>
                <select
                  id="ed-cat"
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label htmlFor="ed-price">Price (₹)</label>
                <input
                  id="ed-price"
                  type="number"
                  required
                  value={editing.price}
                  onChange={(e) => setEditing({ ...editing, price: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="ed-old">MRP (₹)</label>
                <input
                  id="ed-old"
                  type="number"
                  value={editing.oldPrice}
                  onChange={(e) => setEditing({ ...editing, oldPrice: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="ed-stock">Stock</label>
                <input
                  id="ed-stock"
                  type="number"
                  value={editing.stock}
                  onChange={(e) => setEditing({ ...editing, stock: e.target.value })}
                />
              </div>
            </div>

            <label htmlFor="ed-image">Image URL</label>
            <input
              id="ed-image"
              value={editing.image}
              onChange={(e) => setEditing({ ...editing, image: e.target.value })}
            />
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: 'var(--secondary)', marginBottom: '0.75rem' }}>
              <Upload size={14} /> Upload New Image
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                style={{ display: 'none' }}
                onChange={(e) =>
                  handleFileUpload(e.target.files?.[0], (url) =>
                    setEditing((prev) => ({ ...prev, image: url }))
                  )
                }
              />
            </label>

            <label htmlFor="ed-glb">3D Model (.glb) URL</label>
            <input
              id="ed-glb"
              value={editing.model3d}
              onChange={(e) => setEditing({ ...editing, model3d: e.target.value })}
            />
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: 'var(--secondary)', marginBottom: '0.75rem' }}>
              <Upload size={14} /> Upload New 3D Model (.glb)
              <input
                type="file"
                accept=".glb"
                style={{ display: 'none' }}
                onChange={(e) =>
                  handleFileUpload(e.target.files?.[0], (url) =>
                    setEditing((prev) => ({ ...prev, model3d: url }))
                  )
                }
              />
            </label>

            <label htmlFor="ed-desc">Description</label>
            <textarea
              id="ed-desc"
              rows={2}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            />

            <div style={{ display: 'flex', gap: '1.25rem', marginBottom: '1rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, margin: 0 }}>
                <input
                  type="checkbox"
                  checked={Boolean(editing.featured)}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  style={{ width: 'auto', margin: 0 }}
                />
                Featured
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, margin: 0 }}>
                <input
                  type="checkbox"
                  checked={Boolean(editing.newArrival)}
                  onChange={(e) => setEditing({ ...editing, newArrival: e.target.checked })}
                  style={{ width: 'auto', margin: 0 }}
                />
                New Arrival
              </label>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={uploading}>
              Save Changes
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
