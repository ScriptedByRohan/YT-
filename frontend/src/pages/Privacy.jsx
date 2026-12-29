import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { roastApi } from '../api/roast.js';

const POINTS = [
  { icon: '🔐', title: 'HTTP-only cookies', text: 'Your session lives in a secure, HTTP-only cookie the browser cannot read with JavaScript.' },
  { icon: '🛡️', title: 'Encrypted tokens', text: 'Any YouTube OAuth token we store is encrypted at rest with AES-256-GCM. We never expose keys to the frontend.' },
  { icon: '👁️', title: 'Read-only scopes', text: 'We request youtube.readonly — the absolute minimum. We cannot upload, comment, or post on your behalf.' },
  { icon: '🚫', title: 'No watch history', text: 'Private watch history is not accessed through unsupported methods. We only use what the official API permits.' },
  { icon: '📊', title: 'Minimal storage', text: 'We store only a summary of stats plus your roast — not raw video lists — unless you keep your history.' },
  { icon: '🚪', title: 'Revoke anytime', text: 'Disconnect to revoke YouTube access and delete all stored data with a single click.' },
];

export default function Privacy() {
  const { user } = useAuth();
  const { push } = useToast();
  const [deleting, setDeleting] = useState(false);

  const onDelete = async () => {
    if (!window.confirm('Delete ALL your stored data (roasts + YouTube connection)? This cannot be undone.')) return;
    setDeleting(true);
    try {
      await roastApi.deleteAllData();
      push('All your data has been deleted. 👋');
    } catch (e) {
      push(e.uiMessage || 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="container section">
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        <span className="eyebrow">Privacy & security</span>
        <h1 className="section-title">We roast you, we don't leak you</h1>
        <p className="muted" style={{ maxWidth: 640 }}>
          RoastMyTube is built so the joke stays between you and your friends. Here's exactly how
          your data is handled.
        </p>
      </motion.div>

      <div className="grid grid-3 mt-3">
        {POINTS.map((p, i) => (
          <motion.div
            key={p.title}
            className="card card-hover"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.05 }}
          >
            <div style={{ fontSize: 26 }}>{p.icon}</div>
            <h3 style={{ fontSize: 17, margin: '10px 0 6px' }}>{p.title}</h3>
            <p className="muted text-sm">{p.text}</p>
          </motion.div>
        ))}
      </div>

      <div className="card mt-4" style={{ background: 'var(--grad-soft)', borderColor: 'var(--border-strong)' }}>
        <h3 style={{ marginTop: 0 }}>Your rights</h3>
        <p className="muted">
          You can disconnect your YouTube account at any time, which revokes our access at Google
          and clears stored tokens. You can also permanently delete every piece of data we hold about you.
        </p>
        {user ? (
          <button className="btn btn-ghost" onClick={onDelete} disabled={deleting}>
            {deleting ? 'Deleting…' : '🗑️ Delete all my data'}
          </button>
        ) : (
          <Link to="/login" className="btn btn-ghost">Sign in to manage your data</Link>
        )}
      </div>

      <p className="faint text-sm mt-3">
        This app uses the official YouTube Data API v3 and Google OAuth 2.0. It is not affiliated with YouTube or Google.
      </p>
    </div>
  );
}
