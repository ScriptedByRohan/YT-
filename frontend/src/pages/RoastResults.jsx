import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { roastApi } from '../api/roast.js';
import RoastScore from '../components/roast/RoastScore.jsx';
import RoastCard from '../components/roast/RoastCard.jsx';
import ShareCard from '../components/roast/ShareCard.jsx';
import Loading from '../components/ui/Loading.jsx';

export default function RoastResults() {
  const { id } = useParams();
  const { user } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const cardRef = useRef(null);

  const [roast, setRoast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = await roastApi.getOne(id);
        if (alive) setRoast(r);
      } catch (e) {
        if (alive) setError(e.uiMessage || 'Could not load this roast.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => (alive = false);
  }, [id]);

  const buildShareText = () => {
    if (!roast) return '';
    const lines = [
      `🔥 My RoastMyTube score: ${roast.roastScore}/100 (intensity: ${roast.intensity})`,
      `“${roast.verdict}”`,
      roast.funnyPersonality ? `🧠 ${roast.funnyPersonality}` : '',
      ...(roast.categories || []).map((c) => `${c.title}: ${c.content}`),
      '#RoastMyTube',
    ];
    return lines.filter(Boolean).join('\n\n');
  };

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildShareText());
      push('Roast copied to clipboard! 📋');
    } catch {
      push('Could not copy. Try again.', 'error');
    }
  };

  const onDownload = async () => {
    if (!cardRef.current) return;
    setBusy(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: '#1a0c2e',
      });
      const link = document.createElement('a');
      link.download = `roastmytube-${roast.roastScore}.png`;
      link.href = dataUrl;
      link.click();
      push('Roast card downloaded! 📥');
    } catch (e) {
      push('Image export failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const onAgain = async () => {
    setBusy(true);
    try {
      const r = await roastApi.generate(roast?.intensity || 'savage');
      navigate(`/roast/${r.id}`);
    } catch (e) {
      push(e.uiMessage || 'Could not generate another roast.', 'error');
      setBusy(false);
    }
  };

  if (loading) return <Loading label="Fetching your roast…" height={400} />;
  if (error || !roast)
    return (
      <div className="container section center">
        <h2>Roast not found</h2>
        <p className="muted">{error}</p>
        <Link to="/analysis" className="btn btn-primary">Back to analysis</Link>
      </div>
    );

  const cats = roast.categories || [];

  return (
    <div className="container section">
      {/* Header / score */}
      <motion.div
        className="card center"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <span className="tag" style={{ textTransform: 'capitalize' }}>
          Intensity: {roast.intensity}
        </span>
        <div className="row" style={{ justifyContent: 'center', gap: 30, marginTop: 18, flexWrap: 'wrap' }}>
          <RoastScore score={roast.roastScore} />
          <div style={{ maxWidth: 460, textAlign: 'left' }}>
            <h2 style={{ margin: '0 0 8px' }}>Your Roast Verdict</h2>
            <p className="gradient-text" style={{ fontFamily: 'var(--font-display)', fontSize: 22, lineHeight: 1.4, margin: 0 }}>
              “{roast.verdict}”
            </p>
            {roast.funnyPersonality && (
              <p className="muted mt-2"><strong>🧠 Digital personality:</strong> {roast.funnyPersonality}</p>
            )}
          </div>
        </div>

        {/* Quick facts */}
        <div className="grid grid-2 mt-4" style={{ textAlign: 'left' }}>
          {roast.stats?.mostEmbarrassingSubscription && (
            <div className="card" style={{ background: 'var(--surface)' }}>
              <div className="faint text-xs" style={{ textTransform: 'uppercase', letterSpacing: '0.1em' }}>😬 Most embarrassing subscription</div>
              <div style={{ fontWeight: 600, marginTop: 6 }}>{roast.stats.mostEmbarrassingSubscription}</div>
            </div>
          )}
          {roast.stats?.mostQuestionableLike && (
            <div className="card" style={{ background: 'var(--surface)' }}>
              <div className="faint text-xs" style={{ textTransform: 'uppercase', letterSpacing: '0.1em' }}>🤨 Most questionable like</div>
              <div style={{ fontWeight: 600, marginTop: 6 }}>{roast.stats.mostQuestionableLike}</div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Category roasts */}
      <div className="mt-4">
        <h3 className="section-title" style={{ fontSize: 28 }}>The Roast, Category by Category</h3>
        <div className="grid grid-2">
          {cats.map((c, i) => (
            <RoastCard key={c.id} category={c} index={i} />
          ))}
        </div>
      </div>

      {/* Share card + actions */}
      <div className="mt-4 center">
        <h3 className="section-title" style={{ fontSize: 28 }}>Share your shame</h3>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <ShareCard ref={cardRef} roast={roast} user={user} />
        </div>
        <div className="row wrap" style={{ justifyContent: 'center', marginTop: 20, gap: 12 }}>
          <button className="btn btn-primary" onClick={onDownload} disabled={busy}>📥 Download card</button>
          <button className="btn btn-ghost" onClick={onCopy}>📋 Copy roast</button>
          <button className="btn btn-ghost" onClick={onAgain} disabled={busy}>🔥 Roast me again</button>
          <Link to="/analysis" className="btn btn-ghost">← Back</Link>
        </div>
      </div>
    </div>
  );
}
