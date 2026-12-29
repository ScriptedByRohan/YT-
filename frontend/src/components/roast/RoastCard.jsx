import { motion } from 'framer-motion';

const ICONS = {
  personality: '🧠',
  subscription: '📡',
  likes: '❤️',
  digital: '👾',
  verdict: '⚖️',
};

export default function RoastCard({ category, index = 0 }) {
  const icon = ICONS[category.id] || '🔥';
  const isVerdict = category.id === 'verdict';

  return (
    <motion.div
      className={`card card-hover ${isVerdict ? 'verdict-card' : ''}`}
      style={
        isVerdict
          ? { background: 'var(--grad-soft)', borderColor: 'var(--border-strong)' }
          : undefined
      }
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.4, delay: index * 0.07 }}
    >
      <div className="row between">
        <div className="row" style={{ gap: 12 }}>
          <span style={{ fontSize: 26 }}>{icon}</span>
          <h3 style={{ margin: 0, fontSize: 18 }}>{category.title}</h3>
        </div>
      </div>
      <p style={{ marginTop: 14, color: 'var(--text-dim)', fontSize: 15.5, lineHeight: 1.65 }}>
        {category.content}
      </p>
    </motion.div>
  );
}
