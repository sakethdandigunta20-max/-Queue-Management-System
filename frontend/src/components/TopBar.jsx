import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function TopBar() {
  const { manager, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const linkClass = (path) =>
    `px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
      location.pathname === path
        ? 'bg-ink text-paper'
        : 'text-slate hover:bg-ink/5'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-black/10 bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
        <Link to="/queues" className="flex items-center gap-2 group">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-ink text-amber font-mono-tick text-sm font-bold">
            #
          </span>
          <span className="font-display text-lg font-semibold tracking-tight text-ink">
            Queue<span className="text-amber">Board</span>
          </span>
        </Link>

        {manager && (
          <nav className="flex items-center gap-2">
            <Link to="/queues" className={linkClass('/queues')}>Queues</Link>
            <Link to="/dashboard" className={linkClass('/dashboard')}>Dashboard</Link>
            <div className="mx-2 h-5 w-px bg-black/10" />
            <span className="hidden sm:inline text-sm text-slate">{manager.username}</span>
            <button
              onClick={() => { logout(); navigate('/login'); }}
              className="rounded-full border border-black/10 px-3 py-1.5 text-sm font-medium text-slate hover:border-clay hover:text-clay transition-colors"
            >
              Log out
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
