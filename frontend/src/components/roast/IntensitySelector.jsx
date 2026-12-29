const OPTIONS = [
  { id: 'friendly', emoji: '🤝', title: 'Friendly', desc: 'Playful teasing' },
  { id: 'savage', emoji: '🔥', title: 'Savage', desc: 'Witty & cutting' },
  { id: 'brutal', emoji: '💀', title: 'Absolutely Brutal', desc: 'No mercy' },
];

export default function IntensitySelector({ value, onChange }) {
  return (
    <div className="intensity">
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          className={value === o.id ? 'active' : ''}
          onClick={() => onChange(o.id)}
          type="button"
        >
          <span className="emoji">{o.emoji}</span>
          {o.title}
          <div style={{ fontWeight: 400, fontSize: 12, opacity: 0.85 }}>{o.desc}</div>
        </button>
      ))}
    </div>
  );
}
