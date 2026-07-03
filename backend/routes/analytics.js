const express = require('express');
const { readData } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

function minutesBetween(a, b) {
  return (new Date(b).getTime() - new Date(a).getTime()) / 60000;
}

function average(nums) {
  if (!nums.length) return 0;
  return nums.reduce((s, n) => s + n, 0) / nums.length;
}

function isToday(iso) {
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

// Reconstructs "how many people were waiting" over time from the event log,
// then buckets that into hourly points for the last 24h (or since first event).
function buildQueueLengthTrend(events) {
  const relevant = events
    .filter((e) => ['created', 'serving_started', 'cancelled'].includes(e.type))
    .slice()
    .sort((a, b) => new Date(a.at) - new Date(b.at));

  if (relevant.length === 0) return [];

  let waiting = 0;
  const points = []; // { at, waiting }
  for (const e of relevant) {
    if (e.type === 'created') waiting += 1;
    else if (e.type === 'serving_started') waiting = Math.max(0, waiting - 1);
    else if (e.type === 'cancelled' && e.fromStatus === 'waiting') waiting = Math.max(0, waiting - 1);
    points.push({ at: e.at, waiting });
  }

  // Bucket into hourly snapshots (last value wins per hour) for a cleaner chart.
  const buckets = new Map();
  for (const p of points) {
    const d = new Date(p.at);
    d.setMinutes(0, 0, 0);
    buckets.set(d.toISOString(), p.waiting);
  }

  return Array.from(buckets.entries())
    .sort((a, b) => new Date(a[0]) - new Date(b[0]))
    .map(([at, waiting]) => ({ time: at, waitingCount: waiting }));
}

function computeStatsForTokens(tokens, events) {
  const waitTimes = tokens
    .filter((t) => t.servingAt)
    .map((t) => minutesBetween(t.createdAt, t.servingAt));

  const serviceTimes = tokens
    .filter((t) => t.servingAt && t.completedAt)
    .map((t) => minutesBetween(t.servingAt, t.completedAt));

  const completedToday = tokens.filter((t) => t.status === 'completed' && isToday(t.completedAt)).length;
  const cancelledToday = tokens.filter((t) => t.status === 'cancelled' && isToday(t.cancelledAt)).length;
  const createdToday = tokens.filter((t) => isToday(t.createdAt)).length;

  return {
    totalTokens: tokens.length,
    waitingNow: tokens.filter((t) => t.status === 'waiting').length,
    servingNow: tokens.filter((t) => t.status === 'serving').length,
    completedTotal: tokens.filter((t) => t.status === 'completed').length,
    cancelledTotal: tokens.filter((t) => t.status === 'cancelled').length,
    createdToday,
    completedToday,
    cancelledToday,
    avgWaitMinutes: Math.round(average(waitTimes) * 10) / 10,
    avgServiceMinutes: Math.round(average(serviceTimes) * 10) / 10,
    longestCurrentWaitMinutes: Math.round(
      Math.max(
        0,
        ...tokens
          .filter((t) => t.status === 'waiting')
          .map((t) => minutesBetween(t.createdAt, new Date().toISOString()))
      ) * 10
    ) / 10,
    queueLengthTrend: buildQueueLengthTrend(events),
  };
}

// GET /api/analytics/overview -> aggregated across every queue owned by this manager
router.get('/overview', (req, res) => {
  const data = readData();
  const myQueues = data.queues.filter((q) => q.managerId === req.manager.id);
  const myQueueIds = new Set(myQueues.map((q) => q.id));

  const tokens = data.tokens.filter((t) => myQueueIds.has(t.queueId));
  const events = data.events.filter((e) => myQueueIds.has(e.queueId));

  const overall = computeStatsForTokens(tokens, events);

  const perQueue = myQueues.map((q) => {
    const qTokens = tokens.filter((t) => t.queueId === q.id);
    const qEvents = events.filter((e) => e.queueId === q.id);
    const stats = computeStatsForTokens(qTokens, qEvents);
    return { queueId: q.id, queueName: q.name, ...stats };
  });

  res.json({ overall, queues: perQueue });
});

// GET /api/analytics/queues/:id -> detail for a single queue
router.get('/queues/:id', (req, res) => {
  const data = readData();
  const queue = data.queues.find((q) => q.id === req.params.id && q.managerId === req.manager.id);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });

  const tokens = data.tokens.filter((t) => t.queueId === queue.id);
  const events = data.events.filter((e) => e.queueId === queue.id);

  res.json({ queueId: queue.id, queueName: queue.name, ...computeStatsForTokens(tokens, events) });
});

module.exports = router;
