import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import TopBar from '../components/TopBar';

export default function Queues() {
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.listQueues();
      setQueues(data.queues);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    setError('');
    try {
      await api.createQueue(name.trim());
      setName('');
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm('Delete this queue and all its tokens? This cannot be undone.')) return;
    try {
      await api.deleteQueue(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-5 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold text-ink">Your queues</h1>
            <p className="text-sm text-slate">Create a queue for each counter, desk, or service line.</p>
          </div>
          <button
            onClick={() => setShowForm((s) => !s)}
            className="rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-paper hover:bg-ink-soft transition-colors"
          >
            {showForm ? 'Cancel' : '+ New queue'}
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleCreate} className="mb-6 flex gap-2 rise-in rounded-xl border border-black/10 bg-white p-3">
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Queue name, e.g. Front Desk, Pharmacy Counter…"
              className="flex-1 rounded-lg border border-black/10 px-3 py-2 outline-none focus:border-amber"
            />
            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-amber px-4 py-2 font-semibold text-ink disabled:opacity-60"
            >
              {creating ? 'Creating…' : 'Create'}
            </button>
          </form>
        )}

        {error && <p className="mb-4 rounded-md bg-clay/10 px-3 py-2 text-sm text-clay">{error}</p>}

        {loading ? (
          <p className="text-slate">Loading queues…</p>
        ) : queues.length === 0 ? (
          <div className="rounded-xl border border-dashed border-black/15 bg-white/50 p-10 text-center">
            <p className="font-display text-lg text-ink">No queues yet</p>
            <p className="mt-1 text-sm text-slate">Create your first queue to start adding people to it.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {queues.map((q) => (
              <Link
                key={q.id}
                to={`/queues/${q.id}`}
                className="group rise-in rounded-xl border border-black/10 bg-white p-5 transition-all hover:border-amber hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <h2 className="font-display text-lg font-semibold text-ink group-hover:text-amber transition-colors">
                    {q.name}
                  </h2>
                  <button
                    onClick={(e) => handleDelete(q.id, e)}
                    className="text-xs text-slate-light hover:text-clay"
                    title="Delete queue"
                  >
                    ✕
                  </button>
                </div>
                <div className="mt-4 flex gap-4 font-mono-tick">
                  <div>
                    <div className="text-2xl font-semibold text-ink">{q.waitingCount}</div>
                    <div className="text-xs uppercase tracking-wide text-slate-light">Waiting</div>
                  </div>
                  <div>
                    <div className="text-2xl font-semibold text-green">{q.servingCount}</div>
                    <div className="text-xs uppercase tracking-wide text-slate-light">Serving</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
