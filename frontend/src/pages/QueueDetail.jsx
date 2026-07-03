import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api';
import TopBar from '../components/TopBar';
import SplitFlap from '../components/SplitFlap';

function timeAgo(iso) {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return `${h}h ago`;
}

export default function QueueDetail() {
  const { id } = useParams();
  const [queue, setQueue] = useState(null);
  const [tokens, setTokens] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.getQueue(id);
      setQueue(data.queue);
      setTokens(data.tokens);
      setHistory(data.history);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 8000); // light polling to keep wait-times fresh
    return () => clearInterval(interval);
  }, [load]);

  const waiting = tokens.filter((t) => t.status === 'waiting').sort((a, b) => a.position - b.position);
  const serving = tokens.find((t) => t.status === 'serving');

  const runAction = async (action, tokenId) => {
    setBusyId(tokenId);
    setError('');
    try {
      await action();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setAdding(true);
    setError('');
    try {
      await api.addToken(id, name.trim(), note.trim());
      setName('');
      setNote('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <TopBar />
        <p className="mx-auto max-w-6xl px-5 py-8 text-slate">Loading queue…</p>
      </div>
    );
  }

  if (!queue) {
    return (
      <div className="min-h-screen">
        <TopBar />
        <p className="mx-auto max-w-6xl px-5 py-8 text-clay">Queue not found.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-5 py-8">
        <Link to="/queues" className="mb-4 inline-block text-sm text-slate hover:text-ink">← All queues</Link>
        <h1 className="font-display text-2xl font-semibold text-ink">{queue.name}</h1>

        {error && (
          <p className="mt-4 rounded-md bg-clay/10 px-3 py-2 text-sm text-clay">{error}</p>
        )}

        {/* Now serving — signature split-flap board */}
        <section className="mt-6 rounded-2xl bg-ink p-6">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-light">Now serving</p>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <SplitFlap text={serving ? serving.name : 'Empty'} />
            {serving ? (
              <div className="flex gap-2">
                <button
                  onClick={() => runAction(() => api.completeToken(id, serving.id), serving.id)}
                  disabled={busyId === serving.id}
                  className="rounded-lg bg-green px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  Mark complete
                </button>
                <button
                  onClick={() => runAction(() => api.cancelToken(id, serving.id), serving.id)}
                  disabled={busyId === serving.id}
                  className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold text-paper hover:border-clay hover:text-clay disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            ) : waiting.length > 0 ? (
              <button
                onClick={() => runAction(() => api.assignToken(id, waiting[0].id), waiting[0].id)}
                disabled={busyId === waiting[0].id}
                className="rounded-lg bg-amber px-4 py-2 text-sm font-semibold text-ink hover:brightness-105 disabled:opacity-50"
              >
                Call next — {waiting[0].name}
              </button>
            ) : (
              <span className="text-sm text-slate-light">No one waiting</span>
            )}
          </div>
        </section>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          {/* Waiting list */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">
                Waiting <span className="text-slate-light font-normal">({waiting.length})</span>
              </h2>
            </div>

            <form onSubmit={handleAdd} className="mb-4 flex flex-col gap-2 rounded-xl border border-black/10 bg-white p-3 sm:flex-row">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Person's name"
                className="flex-1 rounded-lg border border-black/10 px-3 py-2 outline-none focus:border-amber"
              />
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Note (optional)"
                className="flex-1 rounded-lg border border-black/10 px-3 py-2 outline-none focus:border-amber"
              />
              <button
                type="submit"
                disabled={adding}
                className="rounded-lg bg-ink px-4 py-2 font-semibold text-paper disabled:opacity-60"
              >
                {adding ? 'Adding…' : 'Add token'}
              </button>
            </form>

            {waiting.length === 0 ? (
              <div className="rounded-xl border border-dashed border-black/15 bg-white/50 p-8 text-center text-sm text-slate">
                Nobody is waiting. Add a token above to get started.
              </div>
            ) : (
              <ul className="space-y-2">
                {waiting.map((t, idx) => (
                  <li
                    key={t.id}
                    className="rise-in flex items-center gap-3 rounded-xl border border-black/10 bg-white p-3"
                  >
                    <span className="flap flex h-9 w-9 flex-none items-center justify-center rounded-md bg-paper-dim text-sm font-semibold text-slate">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">{t.name}</p>
                      <p className="truncate text-xs text-slate-light">
                        {t.note ? `${t.note} · ` : ''}waiting {timeAgo(t.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-none items-center gap-1">
                      <button
                        title="Move up"
                        onClick={() => runAction(() => api.moveToken(id, t.id, 'up'), t.id)}
                        disabled={idx === 0 || busyId === t.id}
                        className="h-8 w-8 rounded-md border border-black/10 text-slate hover:border-ink hover:text-ink disabled:opacity-30"
                      >
                        ↑
                      </button>
                      <button
                        title="Move down"
                        onClick={() => runAction(() => api.moveToken(id, t.id, 'down'), t.id)}
                        disabled={idx === waiting.length - 1 || busyId === t.id}
                        className="h-8 w-8 rounded-md border border-black/10 text-slate hover:border-ink hover:text-ink disabled:opacity-30"
                      >
                        ↓
                      </button>
                      {idx === 0 && !serving && (
                        <button
                          onClick={() => runAction(() => api.assignToken(id, t.id), t.id)}
                          disabled={busyId === t.id}
                          className="ml-1 rounded-md bg-amber px-2.5 h-8 text-xs font-semibold text-ink disabled:opacity-50"
                        >
                          Serve
                        </button>
                      )}
                      <button
                        title="Cancel token"
                        onClick={() => runAction(() => api.cancelToken(id, t.id), t.id)}
                        disabled={busyId === t.id}
                        className="ml-1 h-8 w-8 rounded-md border border-black/10 text-slate-light hover:border-clay hover:text-clay disabled:opacity-30"
                      >
                        ✕
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Recent history */}
          <section>
            <h2 className="mb-3 font-display text-lg font-semibold text-ink">Recent activity</h2>
            {history.length === 0 ? (
              <p className="text-sm text-slate">Nothing served or cancelled yet.</p>
            ) : (
              <ul className="space-y-2">
                {history.map((t) => (
                  <li key={t.id} className="flex items-center justify-between rounded-lg border border-black/10 bg-white px-3 py-2 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{t.name}</p>
                      <p className="text-xs text-slate-light">
                        {t.status === 'completed' ? `Served ${timeAgo(t.completedAt)}` : `Cancelled ${timeAgo(t.cancelledAt)}`}
                      </p>
                    </div>
                    <span
                      className={`ml-2 flex-none rounded-full px-2 py-0.5 text-xs font-semibold ${
                        t.status === 'completed' ? 'bg-green/10 text-green' : 'bg-clay/10 text-clay'
                      }`}
                    >
                      {t.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
