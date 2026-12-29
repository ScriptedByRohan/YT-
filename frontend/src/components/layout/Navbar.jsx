import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link to="/" className="brand">
          <span className="logo">🔥</span>
          <span>
            Roast<span className="gradient-text">MyTube</span>
          </span>
        </Link>

        <nav className="nav-links">
          <Link to="/#how" className="hide-sm">How it works</Link>
          <Link to="/privacy" className="hide-sm">Privacy</Link>
          {user ? (
            <>
              <Link to="/analysis" className="hide-sm">Dashboard</Link>
              <button className="btn btn-ghost" onClick={onLogout}>Log out</button>
              <Link to="/analysis">
                <img
                  src={user.picture || '/favicon.svg'}
                  alt={user.name}
                  className="avatar"
                  style={{ width: 38, height: 38 }}
                />
              </Link>
            </>
          ) : (
            <Link to="/login" className="btn btn-primary">Sign in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
