import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';

const EXAMPLES = [
  {
    title: 'Personality Roast',
    icon: '🧠',
    text: "You don't watch videos — you research them. 14 tabs of 'how to be productive' while ordering takeout. Iconic.",
  },
  {
    title: 'Subscription Roast',
    icon: '📡',
    text: "You're subscribed to 3 different 'Learn Piano' channels. You have never played piano. We see you.",
  },
  {
    title: 'Likes Roast',
    icon: '❤️',
    text: "Liking a 47-minute conspiracy video at 3am is a choices — and you made it. Twice.",
  },
];

const STEPS = [
  { n: 1, title: 'Connect Google', text: 'Sign in securely with Google. We request only what we need.' },
  { n: 2, title: 'Authorize YouTube', text: 'Grant read-only YouTube access. Review exactly what we analyze.' },
  { n: 3, title: 'Get Roasted', text: 'Our AI turns your subscriptions and likes into a savage, personal roast.' },
];

export default function Landing() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const onConnect = async () => {
    if (user) return navigate('/analysis');
    await login();
  };

  return (
    <>
      {/* HERO */}
      <section className="hero container">
        <motion.span
          className="tag"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          🔥 AI-powered • Google OAuth • Zero judgment (lies)
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.05 }}
        >
          Your YouTube History<br />Is <span className="gradient-text">Judging You</span>
        </motion.h1>

        <motion.p
          className="lead"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.15 }}
        >
          Connect your account, hand over your questionable subscriptions, and let our AI
          roast your digital soul with surgical precision. Friendly, savage, or absolutely brutal — your call.
        </motion.p>

        <motion.div
          className="hero-cta"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.25 }}
        >
          <motion.button
            className="btn btn-primary btn-lg"
            onClick={onConnect}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            animate={{ boxShadow: ['0 0 30px -10px #ff4d6d', '0 0 60px -8px #a855f7', '0 0 30px -10px #ff4d6d'] }}
            transition={{ boxShadow: { duration: 3, repeat: Infinity }, scale: { type: 'spring' } }}
          >
            🔥 Connect Your YouTube
          </motion.button>
          <a href="#how" className="btn btn-ghost btn-lg">See how it works</a>
        </motion.div>

        <p className="faint text-sm mt-2">No watch history is ever read. Only public subscriptions & likes.</p>
      </section>

      {/* EXAMPLE ROASTS */}
      <section className="section container">
        <div className="center mb-3">
          <span className="eyebrow">Sample roasts</span>
          <h2 className="section-title">What awaits you</h2>
          <p className="muted">Illustrative examples — your roast will be uniquely yours.</p>
        </div>
        <div className="grid grid-3">
          {EXAMPLES.map((ex, i) => (
            <motion.div
              key={ex.title}
              className="card card-hover"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
            >
              <div className="row" style={{ gap: 10 }}>
                <span style={{ fontSize: 24 }}>{ex.icon}</span>
                <h3 style={{ margin: 0 }}>{ex.title}</h3>
              </div>
              <p className="muted mt-2" style={{ fontSize: 15 }}>{ex.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="section container">
        <div className="center mb-3">
          <span className="eyebrow">How it works</span>
          <h2 className="section-title">Three taps to humiliation</h2>
        </div>
        <div className="grid grid-3">
          {STEPS.map((s, i) => (
            <motion.div
              key={s.n}
              className="card"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
            >
              <div
                className="gradient-text"
                style={{ fontFamily: 'var(--font-display)', fontSize: 40, fontWeight: 700 }}
              >
                0{s.n}
              </div>
              <h3 style={{ marginTop: 8 }}>{s.title}</h3>
              <p className="muted">{s.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* PRIVACY / SECURITY */}
      <section className="section container">
        <div className="card" style={{ background: 'var(--grad-soft)', borderColor: 'var(--border-strong)' }}>
          <div className="grid grid-2" style={{ alignItems: 'center' }}>
            <div>
              <span className="eyebrow"> Privacy & security</span>
              <h2 className="section-title">We roast you, we don't leak you</h2>
              <p className="muted">
                OAuth tokens are encrypted at rest, sessions live in HTTP-only cookies, and we
                never touch your private watch history. Revoke access anytime with one click.
              </p>
              <Link to="/privacy" className="btn btn-ghost mt-2">Read our privacy pledge</Link>
            </div>
            <div className="pill-row" style={{ alignContent: 'center' }}>
              {['🔐 HTTP-only cookies', '🛡️ Encrypted tokens', '👁️ Read-only scopes', '🚪 One-click revoke', '🗑️ Delete my data', '⚡ Rate limited'].map((t) => (
                <span key={t} className="tag">{t}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="section container center">
        <h2 className="section-title">Ready to be judged?</h2>
        <p className="muted mb-3">It's free. It's funny. It's slightly personal.</p>
        <button className="btn btn-primary btn-lg" onClick={onConnect}>🔥 Connect Your YouTube</button>
      </section>
    </>
  );
}
