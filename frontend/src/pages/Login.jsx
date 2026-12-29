import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';

const ERROR_COPY = {
  access_denied: 'You denied access. No hard feelings (we think).',
  invalid_callback: 'The login response was incomplete. Try again.',
  state_mismatch: 'Security check failed. Please try logging in again.',
  auth_failed: 'Google login failed. Please try again.',
  oauth_not_configured:
    'Google OAuth is not configured on the server yet. Add GOOGLE_CLIENT_ID/SECRET to the backend .env.',
};

export default function Login() {
  const { user, login, meta } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const error = params.get('error');

  useEffect(() => {
    if (user) navigate('/analysis', { replace: true });
  }, [user, navigate]);

  const onGoogle = async () => {
    try {
      setBusy(true);
      await login(); // redirects to Google
    } catch {
      setBusy(false);
    }
  };

  return (
    <div className="login-shell">
      <motion.div
        className="login-card card"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div style={{ fontSize: 42 }}>🔥</div>
        <h1 style={{ fontSize: 30, margin: '12px 0 4px' }}>
          Welcome to <span className="gradient-text">RoastMyTube</span>
        </h1>
        <p className="muted">Sign in to let AI judge your YouTube soul.</p>

        {error && <div className="error-box mt-3">{ERROR_COPY[error] || 'Something went wrong.'}</div>}

        {meta && !meta.googleConfigured && (
          <div className="notice mt-3">
            ⚠️ Google OAuth isn't configured on the server. The backend needs GOOGLE_CLIENT_ID and
            GOOGLE_CLIENT_SECRET before login will work.
          </div>
        )}

        <div className="mt-4">
          <button className="google-btn full" onClick={onGoogle} disabled={busy}>
            {busy ? (
              <span className="spinner" style={{ width: 20, height: 20 }} />
            ) : (
              <GoogleIcon />
            )}
            Continue with Google
          </button>
        </div>

        <p className="faint text-sm mt-3">
          By continuing you agree to hand over your questionable taste. <Link to="/privacy" style={{ color: 'var(--text-dim)' }}>Privacy</Link>
        </p>
        <Link to="/" className="btn btn-ghost mt-2">← Back home</Link>
      </motion.div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 48 48">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.6 30.1 0 24 0 14.6 0 6.4 5.4 2.5 13.2l7.8 6c1.9-5.6 7-9.7 13.7-9.7z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.5 3-2.2 5.5-4.7 7.2l7.3 5.7c4.3-4 6.7-9.9 6.7-17.4z" />
      <path fill="#FBBC05" d="M10.3 28.2c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6C1 16.5 0 20.1 0 24s1 7.5 2.5 10.2l7.8-6z" />
      <path fill="#34A853" d="M24 48c6.1 0 11.3-2 15.1-5.5l-7.3-5.7c-2 1.4-4.7 2.3-7.8 2.3-6.7 0-12.4-4.1-14.4-10.2l-7.8 6C6.4 42.6 14.6 48 24 48z" />
    </svg>
  );
}
