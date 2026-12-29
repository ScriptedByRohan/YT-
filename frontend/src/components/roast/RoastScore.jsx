import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * Animated circular roast score (0–100). Counts up on mount.
 */
export default function RoastScore({ score = 0, size = 160 }) {
  const [val, setVal] = useState(0);

  useEffect(() => {
    let raf;
    const start = performance.now();
    const dur = 1100;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(eased * score));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [score]);

  const r = size / 2 - 12;
  const circ = 2 * Math.PI * r;
  const dash = (val / 100) * circ;

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size}>
        <defs>
          <linearGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff4d6d" />
            <stop offset="0.5" stopColor="#ff8a3d" />
            <stop offset="1" stopColor="#a855f7" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth="12" fill="none" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} stroke="url(#scoreGrad)" strokeWidth="12"
          fill="none" strokeLinecap="round" strokeDasharray={circ}
          animate={{ strokeDashoffset: circ - dash }} transition={{ duration: 1.1, ease: 'easeOut' }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div
        style={{
          position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center',
        }}
      >
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: size * 0.28, fontWeight: 700, lineHeight: 1 }}>
            {val}
          </div>
          <div className="text-xs faint">ROAST SCORE</div>
        </div>
      </div>
    </div>
  );
}
