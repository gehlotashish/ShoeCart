import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../utils/api';
import { useToast } from '../context/ToastContext';

/**
 * Two-step Forgot / Reset Password flow backed by `/api/auth/forgot-password` and `/api/auth/reset-password`.
 */
export default function ForgotPassword() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequest = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const data = await apiRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: { email: email.trim() },
      });
      setInfo(data.message);
      if (data.devResetToken) {
        setToken(data.devResetToken);
      }
      setStep('reset');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const data = await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: { token: token.trim(), password },
      });
      showToast(data.message || 'Password reset!');
      navigate('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page">
      <div className="container" style={{ paddingTop: '2.5rem', paddingBottom: '4rem' }}>
        {step === 'request' ? (
          <form className="form-page" onSubmit={handleRequest}>
            <span className="eyebrow-tag eyebrow-tag--dark" style={{ marginBottom: '0.75rem' }}>
              Account Recovery
            </span>
            <h1 className="section-title" style={{ fontSize: '1.75rem' }}>
              Forgot Password
            </h1>
            <p className="section-sub" style={{ marginBottom: '1.5rem' }}>
              Enter your registered email to receive a password reset token.
            </p>

            {error && (
              <p
                role="alert"
                style={{
                  background: 'var(--danger-soft)',
                  color: '#b91c1c',
                  padding: '0.75rem',
                  borderRadius: 'var(--radius)',
                  fontSize: '0.875rem',
                }}
              >
                {error}
              </p>
            )}

            <label htmlFor="fp-email">Email</label>
            <input
              id="fp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Generating...' : 'Send Reset Token'}
            </button>

            <p style={{ textAlign: 'center', marginTop: '1.25rem', marginBottom: 0, fontSize: '0.9rem' }}>
              Remembered it?{' '}
              <Link to="/login" style={{ fontWeight: 700, color: 'var(--secondary)' }}>
                Back to Sign In
              </Link>
            </p>
          </form>
        ) : (
          <form className="form-page" onSubmit={handleReset}>
            <span className="eyebrow-tag eyebrow-tag--dark" style={{ marginBottom: '0.75rem' }}>
              Step 2 of 2
            </span>
            <h1 className="section-title" style={{ fontSize: '1.75rem' }}>
              Reset Password
            </h1>
            {info && (
              <p
                style={{
                  background: '#ecfccb',
                  color: '#365314',
                  padding: '0.75rem',
                  borderRadius: 'var(--radius)',
                  fontSize: '0.85rem',
                }}
              >
                {info}
              </p>
            )}
            {error && (
              <p
                role="alert"
                style={{
                  background: 'var(--danger-soft)',
                  color: '#b91c1c',
                  padding: '0.75rem',
                  borderRadius: 'var(--radius)',
                  fontSize: '0.875rem',
                }}
              >
                {error}
              </p>
            )}

            <label htmlFor="rp-token">Reset Token</label>
            <input
              id="rp-token"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste reset token"
            />

            <label htmlFor="rp-pass">New Password</label>
            <input
              id="rp-pass"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 characters"
            />

            <label htmlFor="rp-confirm">Confirm New Password</label>
            <input
              id="rp-confirm"
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter password"
            />

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
