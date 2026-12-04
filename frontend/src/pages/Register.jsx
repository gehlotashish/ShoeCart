import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

/**
 * Registration page creating a new user account via AuthContext & backend API.
 */
export default function Register() {
  const { register, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/profile" replace />;
  }

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    const res = await register({
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      password: form.password,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    showToast('Account created!');
    navigate('/profile');
  };

  return (
    <main className="page">
      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <form className="form-page" onSubmit={handleSubmit}>
          <h1 className="section-title" style={{ fontSize: '1.75rem' }}>
            Create Account
          </h1>
          <p className="section-sub" style={{ marginBottom: '1.5rem' }}>
            Join ShoeKart for faster checkout and order tracking.
          </p>

          {error && (
            <p
              role="alert"
              style={{
                background: '#fee2e2',
                color: '#b91c1c',
                padding: '0.75rem',
                borderRadius: 'var(--radius)',
                fontSize: '0.875rem',
              }}
            >
              {error}
            </p>
          )}

          <label htmlFor="reg-name">Full Name</label>
          <input id="reg-name" required value={form.name} onChange={update('name')} placeholder="Aarav Sharma" />

          <label htmlFor="reg-email">Email</label>
          <input id="reg-email" type="email" required value={form.email} onChange={update('email')} placeholder="you@example.com" />

          <label htmlFor="reg-phone">Phone (optional)</label>
          <input id="reg-phone" type="tel" value={form.phone} onChange={update('phone')} placeholder="+91 98765 43210" />

          <label htmlFor="reg-password">Password</label>
          <input id="reg-password" type="password" required value={form.password} onChange={update('password')} placeholder="Min 6 characters" />

          <label htmlFor="reg-confirm">Confirm Password</label>
          <input id="reg-confirm" type="password" required value={form.confirm} onChange={update('confirm')} placeholder="Re-enter password" />

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Creating Account...' : 'Register'}
          </button>

          <p style={{ textAlign: 'center', marginTop: '1.25rem', marginBottom: 0, fontSize: '0.9rem' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ fontWeight: 700, color: 'var(--secondary)' }}>
              Sign In
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
