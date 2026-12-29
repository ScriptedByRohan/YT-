import { forwardRef } from 'react';

/**
 * The shareable roast card. Rendered off to the side (or in a modal) and
 * captured to PNG via html-to-image in the RoastResults page.
 * forwardRef so the parent can screenshot exactly this node.
 */
const ShareCard = forwardRef(function ShareCard({ roast, user }, ref) {
  const score = roast?.roastScore ?? 0;
  const categories = (roast?.categories || []).filter((c) => c.id !== 'verdict');

  return (
    <div ref={ref} className="share-card">
      {/* decorative blobs */}
      <div style={{ position: 'absolute', top: -60, right: -40, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,77,109,0.45), transparent 70%)', filter: 'blur(20px)' }} />
      <div style={{ position: 'absolute', bottom: -60, left: -40, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(168,85,247,0.4), transparent 70%)', filter: 'blur(20px)' }} />

      <div className="sc-top">
        <div>
          <div style={{ fontSize: 13, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#ff9d6e', fontWeight: 700 }}>
            RoastMyTube
          </div>
          <div style={{ fontSize: 13, color: '#c7b2d8' }}>
            {user?.name ? `Roasted: ${user.name}` : 'Anonymous victim'}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div
            className="sc-score"
            style={{ color: '#ff8a3d', background: 'none', WebkitTextFillColor: '#ff8a3d' }}
          >
            {score}
          </div>
          <div style={{ fontSize: 11, color: '#c7b2d8' }}>/ 100 ROASTED</div>
        </div>
      </div>

      <div className="sc-verdict">“{roast?.verdict}”</div>

      {roast?.funnyPersonality && (
        <div className="sc-cats">
          <div className="sc-cat">
            <strong style={{ color: '#fff' }}>🧠 Digital personality:</strong> {roast.funnyPersonality}
          </div>
          {roast?.stats?.mostEmbarrassingSubscription && (
            <div className="sc-cat">
              <strong style={{ color: '#fff' }}>😬 Most embarrassing sub:</strong>{' '}
              {roast.stats.mostEmbarrassingSubscription}
            </div>
          )}
          {roast?.stats?.mostQuestionableLike && (
            <div className="sc-cat">
              <strong style={{ color: '#fff' }}>🤨 Most questionable like:</strong>{' '}
              {roast.stats.mostQuestionableLike}
            </div>
          )}
        </div>
      )}

      {categories.length > 0 && (
        <div className="sc-cats" style={{ marginTop: 14 }}>
          {categories.map((c) => (
            <div className="sc-cat" key={c.id}>
              <strong style={{ color: '#ff9d6e' }}>{c.title}:</strong> {c.content}
            </div>
          ))}
        </div>
      )}

      <div className="sc-foot">
        <span>🔥 roastmytube.app</span>
        <span style={{ textTransform: 'capitalize' }}>Intensity: {roast?.intensity}</span>
      </div>
    </div>
  );
});

export default ShareCard;
