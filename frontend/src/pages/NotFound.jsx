import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function NotFound() {
  return (
    <div className="container section center">
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <div style={{ fontSize: 80 }}>🤔</div>
        <h1 className="section-title">404 — This page got roasted</h1>
        <p className="muted">The link you followed doesn't exist. Maybe your YouTube history ate it.</p>
        <Link to="/" className="btn btn-primary mt-2">🏠 Take me home</Link>
      </motion.div>
    </div>
  );
}
