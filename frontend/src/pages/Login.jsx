import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

/**
 * Login page authenticating existing users via AuthContext & backend JWT API.
 */
export default function Login() {
  const { user, login, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={from || (user?.role === 'admin' ? '/admin' : '/profile')} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await login({ email: email.trim(), password });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    showToast('Welcome back!');
    const target = from || (res.user?.role === 'admin' ? '/admin' : '/profile');
    navigate(target, { replace: true });
  };

  return (
    <main className="page">
      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <form className="form-page" onSubmit={handleSubmit}>
          <h1 className="section-title" style={{ fontSize: '1.75rem' }}>
            Sign In
          </h1>
          <p className="section-sub" style={{ marginBottom: '1.5rem' }}>
            Access your orders, wishlist, and saved details.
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

          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />

          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Signing In...' : 'Login'}
          </button>

          <p style={{ textAlign: 'center', marginTop: '0.9rem', marginBottom: 0, fontSize: '0.86rem' }}>
            <Link to="/forgot-password" style={{ color: 'var(--gray-600)', fontWeight: 600 }}>
              Forgot password?
            </Link>
          </p>

          <p style={{ textAlign: 'center', marginTop: '0.75rem', marginBottom: 0, fontSize: '0.9rem' }}>
            New to ShoeKart?{' '}
            <Link to="/register" style={{ fontWeight: 700, color: 'var(--secondary)' }}>
              Create an account
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
