export default function Loading({ label = 'Loading…', height }) {
  return (
    <div className="loading-wrap" style={height ? { minHeight: height } : undefined}>
      <div className="spinner" />
      {label && <div className="label">{label}</div>}
    </div>
  );
}
