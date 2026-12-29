import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div>
          <div className="brand" style={{ fontSize: 16 }}>
            <span className="logo">🔥</span> Roast<span className="gradient-text">MyTube</span>
          </div>
          <p className="faint" style={{ marginTop: 8 }}>
            Your YouTube history is judging you. All in good fun.
          </p>
        </div>
        <div className="row wrap" style={{ gap: 22 }}>
          <Link to="/privacy">Privacy</Link>
          <a href="https://developers.google.com/youtube/v3" target="_blank" rel="noreferrer">YouTube API</a>
          <span className="faint">© {new Date().getFullYear()} RoastMyTube</span>
        </div>
      </div>
    </footer>
  );
}
