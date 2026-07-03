import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await register(username, password);
      navigate('/queues');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-4">
      <div className="w-full max-w-sm rise-in">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-amber font-mono-tick text-xl font-bold text-ink">
            #
          </div>
          <h1 className="font-display text-2xl font-semibold text-paper">Create manager account</h1>
          <p className="mt-1 text-sm text-slate-light">Set up your access to the counter</p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-2xl bg-ink-soft p-6 shadow-xl border border-white/5">
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-light">
            Username
          </label>
          <input
            autoFocus
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="At least 3 characters"
            className="mb-4 w-full rounded-lg border border-white/10 bg-ink px-3 py-2.5 text-paper placeholder:text-slate outline-none focus:border-amber"
          />

          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-light">
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 4 characters"
            className="mb-4 w-full rounded-lg border border-white/10 bg-ink px-3 py-2.5 text-paper placeholder:text-slate outline-none focus:border-amber"
          />

          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-light">
            Confirm password
          </label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="••••••••"
            className="mb-2 w-full rounded-lg border border-white/10 bg-ink px-3 py-2.5 text-paper placeholder:text-slate outline-none focus:border-amber"
          />

          {error && (
            <p className="mb-3 rounded-md bg-clay/10 px-3 py-2 text-sm text-clay">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-3 w-full rounded-lg bg-amber py-2.5 font-semibold text-ink transition-transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60"
          >
            {loading ? 'Creating account…' : 'Create account'}
          </button>

          <p className="mt-4 text-center text-sm text-slate-light">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-amber hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
