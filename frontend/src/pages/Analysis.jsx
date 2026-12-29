import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { youtubeApi } from '../api/youtube.js';
import { roastApi } from '../api/roast.js';
import IntensitySelector from '../components/roast/IntensitySelector.jsx';
import Loading from '../components/ui/Loading.jsx';

const ANALYZING_STEPS = [
  'Reading your subscriptions…',
  'Judging your taste in channels…',
  'Examining what you like at 3am…',
  'Cross-referencing questionable choices…',
  'Summoning the roast spirit…',
  'Preparing the verdict…',
];

export default function Analysis() {
  const { user } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const [status, setStatus] = useState(null);
  const [preview, setPreview] = useState(null);
  const [intensity, setIntensity] = useState('savage');
  const [connecting, setConnecting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  const ytResult = params.get('youtube');

  const loadStatus = useCallback(async () => {
    setStatus(null);
    setError(null);
    try {
      const s = await youtubeApi.status();
      setStatus(s);
      if (s.connected) {
        const p = await youtubeApi.preview();
        setPreview(p);
      }
    } catch (e) {
      setError(e.uiMessage || 'Could not load YouTube status.');
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  // React to OAuth redirect results.
  useEffect(() => {
    if (!ytResult) return;
    if (ytResult === 'connected') push('YouTube connected! 🔥');
    if (ytResult === 'denied') push('YouTube access denied.', 'error');
    if (ytResult === 'error') push('Could not connect YouTube.', 'error');
    setParams({}, { replace: true });
    if (ytResult === 'connected') loadStatus();
  }, [ytResult]); // eslint-disable-line

  const onConnect = async () => {
    try {
      setConnecting(true);
      await youtubeApi.beginConnect(); // redirects to Google
    } catch (e) {
      setConnecting(false);
      setError(e.uiMessage || 'Could not start YouTube authorization.');
      push('YouTube authorization failed.', 'error');
    }
  };

  const onDisconnect = async () => {
    try {
      await youtubeApi.disconnect();
      setStatus({ connected: false });
      setPreview(null);
      push('YouTube disconnected.');
    } catch (e) {
      push(e.uiMessage || 'Disconnect failed.', 'error');
    }
  };

  const onGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const roast = await roastApi.generate(intensity);
      navigate(`/roast/${roast.id}`);
    } catch (e) {
      setGenerating(false);
      setError(e.uiMessage || 'Roast generation failed.');
      if (e.code === 'ai_not_configured') {
        setError(
          'The AI roast engine is not configured on the server. Set GEMINI_API_KEY (or OPENAI_API_KEY) in the backend .env to enable roasts.'
        );
      }
      push('Roast failed.', 'error');
    }
  };

  if (!user) return <Loading label="Loading your profile…" />;

  return (
    <div className="container section">
      {/* Profile header */}
      <motion.div
        className="card row between wrap"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="row" style={{ gap: 16 }}>
          <img src={user.picture} alt={user.name} className="avatar" style={{ width: 64, height: 64 }} />
          <div>
            <h2 style={{ margin: 0 }}>{user.name}</h2>
            <p className="muted text-sm" style={{ margin: 0 }}>{user.email}</p>
          </div>
        </div>
        <LinkToSource />
      </motion.div>

      <AnimatePresence mode="wait">
        {generating ? (
          <Generating key="gen" />
        ) : status === null ? (
          <Loading key="load" label="Checking your YouTube connection…" height={300} />
        ) : !status.connected ? (
          <NotConnected
            key="nc"
            connecting={connecting}
            onConnect={onConnect}
            onDisconnect={onDisconnect}
          />
        ) : (
          <Connected
            key="c"
            status={status}
            preview={preview}
            intensity={intensity}
            setIntensity={setIntensity}
            onGenerate={onGenerate}
            onDisconnect={onDisconnect}
            error={error}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function LinkToSource() {
  return (
    <span className="tag" title="Data sourced via the official YouTube Data API v3">
      📡 YouTube Data API v3
    </span>
  );
}

function NotConnected({ connecting, onConnect }) {
  return (
    <motion.div
      className="card center mt-3"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div style={{ fontSize: 46 }}>📺</div>
      <h2 style={{ marginTop: 10 }}>Connect your YouTube</h2>
      <p className="muted" style={{ maxWidth: 480, margin: '0 auto' }}>
        We need read-only access to your subscriptions and liked videos to roast you properly.
        We never read your private watch history.
      </p>
      <button className="btn btn-primary btn-lg mt-3" onClick={onConnect} disabled={connecting}>
        {connecting ? (
          <><span className="spinner" style={{ width: 18, height: 18 }} /> Redirecting…</>
        ) : (
          '🔗 Authorize YouTube access'
        )}
      </button>
      <p className="faint text-xs mt-2">
        You'll grant the <code>youtube.readonly</code> scope on Google's consent screen.
      </p>
    </motion.div>
  );
}

function Connected({ status, preview, intensity, setIntensity, onGenerate, onDisconnect, error }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mt-3">
      <div className="notice mb-3">
        ✅ YouTube connected{status.channelTitle ? ` as “${status.channelTitle}”` : ''}.{' '}
        <button className="btn btn-ghost" style={{ padding: '6px 14px', marginLeft: 8 }} onClick={onDisconnect}>
          Disconnect
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-3 mb-3">
        <div className="card stat center">
          <div className="num gradient-text">{preview?.willAnalyze?.subscriptionCount ?? '—'}</div>
          <div className="label">Subscriptions</div>
        </div>
        <div className="card stat center">
          <div className="num gradient-text">{preview?.willAnalyze?.likeCount ?? '—'}</div>
          <div className="label">Liked videos</div>
        </div>
        <div className="card stat center">
          <div className="num gradient-text">{(preview?.willAnalyze?.topCategories ?? []).length}</div>
          <div className="label">Content categories</div>
        </div>
      </div>

      {/* Transparent preview */}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>🔍 Exactly what we'll analyze</h3>
        <p className="muted text-sm">
          {preview?.note}
        </p>
        <div className="grid grid-2">
          <div>
            <h4 className="text-sm faint" style={{ textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Sample subscriptions
            </h4>
            <div className="pill-row mt-1">
              {(preview?.willAnalyze?.sampleSubscriptions ?? []).slice(0, 12).map((s) => (
                <span key={s} className="tag">{s}</span>
              ))}
              {(preview?.willAnalyze?.sampleSubscriptions ?? []).length === 0 && (
                <span className="faint text-sm">No subscriptions found.</span>
              )}
            </div>
          </div>
          <div>
            <h4 className="text-sm faint" style={{ textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Top categories
            </h4>
            <div className="pill-row mt-1">
              {(preview?.willAnalyze?.topCategories ?? []).map((c) => (
                <span key={c} className="tag">{c}</span>
              ))}
              {(preview?.willAnalyze?.topCategories ?? []).length === 0 && (
                <span className="faint text-sm">—</span>
              )}
            </div>
          </div>
        </div>
        {(preview?.willAnalyze?.sampleLikedTitles ?? []).length > 0 && (
          <div className="mt-3">
            <h4 className="text-sm faint" style={{ textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Sample liked videos
            </h4>
            <div className="pill-row mt-1">
              {preview.willAnalyze.sampleLikedTitles.slice(0, 12).map((t) => (
                <span key={t} className="tag">{t.length > 40 ? t.slice(0, 40) + '…' : t}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Intensity + generate */}
      <div className="card mt-3">
        <h3 style={{ marginTop: 0 }}>Choose your pain level</h3>
        <div className="mt-2">
          <IntensitySelector value={intensity} onChange={setIntensity} />
        </div>
        {error && <div className="error-box mt-3">{error}</div>}
        <button className="btn btn-primary btn-lg full mt-3" onClick={onGenerate}>
          🔥 Roast Me Now
        </button>
      </div>
    </motion.div>
  );
}

function Generating() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, ANALYZING_STEPS.length - 1)), 900);
    return () => clearInterval(id);
  }, []);

  return (
    <motion.div
      className="card center mt-3"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ padding: 60 }}
    >
      <motion.div
        animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.08, 1] }}
        transition={{ duration: 1.2, repeat: Infinity }}
        style={{ fontSize: 60 }}
      >
        🔥
      </motion.div>
      <div className="spinner mt-3" />
      <AnimatePresence mode="wait">
        <motion.h3
          key={step}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          style={{ minHeight: 30 }}
        >
          {ANALYZING_STEPS[step]}
        </motion.h3>
      </AnimatePresence>
      <p className="faint text-sm">This usually takes a few seconds. Sit with your choices.</p>
    </motion.div>
  );
}
