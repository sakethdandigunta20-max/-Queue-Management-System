import { useEffect, useState } from 'react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar, Legend,
} from 'recharts';
import { api } from '../api';
import TopBar from '../components/TopBar';

function StatCard({ label, value, unit, accent }) {
  return (
    <div className="rounded-xl border border-black/10 bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-light">{label}</p>
      <p className={`mt-1 font-mono-tick text-2xl font-semibold ${accent || 'text-ink'}`}>
        {value}
        {unit && <span className="ml-1 text-sm font-medium text-slate-light">{unit}</span>}
      </p>
    </div>
  );
}

function formatHour(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const d = await api.analyticsOverview();
        if (mounted) setData(d);
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 10000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen">
        <TopBar />
        <p className="mx-auto max-w-6xl px-5 py-8 text-slate">Loading analytics…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen">
        <TopBar />
        <p className="mx-auto max-w-6xl px-5 py-8 text-clay">{error}</p>
      </div>
    );
  }

  const { overall, queues } = data;
  const trend = overall.queueLengthTrend.map((p) => ({ ...p, label: formatHour(p.time) }));
  const waitByQueue = queues.map((q) => ({
    name: q.queueName,
    'Avg wait (min)': q.avgWaitMinutes,
    'Avg service (min)': q.avgServiceMinutes,
  }));

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="mx-auto max-w-6xl px-5 py-8">
        <h1 className="font-display text-2xl font-semibold text-ink">Dashboard</h1>
        <p className="mb-6 text-sm text-slate">Live analytics across all of your queues.</p>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Waiting now" value={overall.waitingNow} accent="text-amber" />
          <StatCard label="Being served" value={overall.servingNow} accent="text-green" />
          <StatCard label="Avg wait time" value={overall.avgWaitMinutes} unit="min" />
          <StatCard label="Avg service time" value={overall.avgServiceMinutes} unit="min" />
          <StatCard label="Created today" value={overall.createdToday} />
          <StatCard label="Completed today" value={overall.completedToday} accent="text-green" />
          <StatCard label="Cancelled today" value={overall.cancelledToday} accent="text-clay" />
          <StatCard label="Longest current wait" value={overall.longestCurrentWaitMinutes} unit="min" />
        </div>

        <section className="mt-8 rounded-xl border border-black/10 bg-white p-5">
          <h2 className="mb-1 font-display text-lg font-semibold text-ink">Queue length trend</h2>
          <p className="mb-4 text-sm text-slate">Number of people waiting, tracked over time across all queues.</p>
          {trend.length === 0 ? (
            <p className="text-sm text-slate-light">Not enough activity yet to chart a trend.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#00000010" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#4B5566' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#4B5566' }} />
                <Tooltip />
                <Line type="monotone" dataKey="waitingCount" name="Waiting" stroke="#F2A93B" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </section>

        <section className="mt-8 rounded-xl border border-black/10 bg-white p-5">
          <h2 className="mb-1 font-display text-lg font-semibold text-ink">Wait vs. service time by queue</h2>
          <p className="mb-4 text-sm text-slate">Compare how long people wait vs. how long they're served, per queue.</p>
          {waitByQueue.length === 0 ? (
            <p className="text-sm text-slate-light">Create a queue and process a few tokens to see this chart.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={waitByQueue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#00000010" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#4B5566' }} />
                <YAxis tick={{ fontSize: 12, fill: '#4B5566' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Avg wait (min)" fill="#F2A93B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Avg service (min)" fill="#3C9A5F" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </section>

        <section className="mt-8">
          <h2 className="mb-3 font-display text-lg font-semibold text-ink">Per-queue breakdown</h2>
          <div className="overflow-x-auto rounded-xl border border-black/10 bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/10 text-xs uppercase tracking-wide text-slate-light">
                  <th className="px-4 py-3">Queue</th>
                  <th className="px-4 py-3">Waiting</th>
                  <th className="px-4 py-3">Serving</th>
                  <th className="px-4 py-3">Completed</th>
                  <th className="px-4 py-3">Cancelled</th>
                  <th className="px-4 py-3">Avg wait</th>
                  <th className="px-4 py-3">Avg service</th>
                </tr>
              </thead>
              <tbody>
                {queues.map((q) => (
                  <tr key={q.queueId} className="border-b border-black/5 last:border-0">
                    <td className="px-4 py-3 font-medium text-ink">{q.queueName}</td>
                    <td className="px-4 py-3">{q.waitingNow}</td>
                    <td className="px-4 py-3">{q.servingNow}</td>
                    <td className="px-4 py-3">{q.completedTotal}</td>
                    <td className="px-4 py-3">{q.cancelledTotal}</td>
                    <td className="px-4 py-3">{q.avgWaitMinutes} min</td>
                    <td className="px-4 py-3">{q.avgServiceMinutes} min</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
