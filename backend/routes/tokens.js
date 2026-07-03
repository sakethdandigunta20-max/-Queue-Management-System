const express = require('express');
const { readData, writeData, nextId } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

function getOwnedQueue(data, queueId, managerId) {
  return data.queues.find((q) => q.id === queueId && q.managerId === managerId);
}

function logEvent(data, queueId, tokenId, type, extra = {}) {
  data.events.push({
    id: nextId('evt'),
    queueId,
    tokenId,
    type,
    at: new Date().toISOString(),
    ...extra,
  });
}

// POST /api/queues/:queueId/tokens  { name, note }
router.post('/:queueId/tokens', async (req, res) => {
  const data = readData();
  const queue = getOwnedQueue(data, req.params.queueId, req.manager.id);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });

  const { name, note } = req.body || {};
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Person / token name is required' });
  }

  const waitingTokens = data.tokens.filter(
    (t) => t.queueId === queue.id && t.status === 'waiting'
  );
  const maxPosition = waitingTokens.reduce((max, t) => Math.max(max, t.position), 0);

  const token = {
    id: nextId('tok'),
    queueId: queue.id,
    name: name.trim(),
    note: (note || '').trim(),
    status: 'waiting',
    position: maxPosition + 1,
    createdAt: new Date().toISOString(),
    servingAt: null,
    completedAt: null,
    cancelledAt: null,
  };
  data.tokens.push(token);
  logEvent(data, queue.id, token.id, 'created');
  await writeData(data);

  res.status(201).json({ token });
});

// PATCH /api/queues/:queueId/tokens/:tokenId/move  { direction: 'up' | 'down' }
router.patch('/:queueId/tokens/:tokenId/move', async (req, res) => {
  const data = readData();
  const queue = getOwnedQueue(data, req.params.queueId, req.manager.id);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });

  const { direction } = req.body || {};
  if (!['up', 'down'].includes(direction)) {
    return res.status(400).json({ error: "direction must be 'up' or 'down'" });
  }

  const waiting = data.tokens
    .filter((t) => t.queueId === queue.id && t.status === 'waiting')
    .sort((a, b) => a.position - b.position);

  const idx = waiting.findIndex((t) => t.id === req.params.tokenId);
  if (idx === -1) return res.status(404).json({ error: 'Token not found in waiting list' });

  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= waiting.length) {
    return res.status(400).json({ error: `Token is already at the ${direction === 'up' ? 'top' : 'bottom'}` });
  }

  const a = waiting[idx];
  const b = waiting[swapIdx];
  const tmp = a.position;
  a.position = b.position;
  b.position = tmp;

  await writeData(data);
  res.json({ success: true });
});

// PATCH /api/queues/:queueId/tokens/:tokenId/assign -> move top waiting token to "serving"
router.patch('/:queueId/tokens/:tokenId/assign', async (req, res) => {
  const data = readData();
  const queue = getOwnedQueue(data, req.params.queueId, req.manager.id);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });

  const alreadyServing = data.tokens.find(
    (t) => t.queueId === queue.id && t.status === 'serving'
  );
  if (alreadyServing && alreadyServing.id !== req.params.tokenId) {
    return res.status(409).json({
      error: `"${alreadyServing.name}" is already being served. Complete or cancel it first.`,
    });
  }

  const token = data.tokens.find((t) => t.id === req.params.tokenId && t.queueId === queue.id);
  if (!token || token.status !== 'waiting') {
    return res.status(400).json({ error: 'Only a waiting token can be assigned for service' });
  }

  const topWaiting = data.tokens
    .filter((t) => t.queueId === queue.id && t.status === 'waiting')
    .sort((a, b) => a.position - b.position)[0];

  if (topWaiting.id !== token.id) {
    return res.status(400).json({ error: 'Only the token at the top of the queue can be assigned' });
  }

  token.status = 'serving';
  token.servingAt = new Date().toISOString();
  logEvent(data, queue.id, token.id, 'serving_started');
  await writeData(data);

  res.json({ token });
});

// PATCH /api/queues/:queueId/tokens/:tokenId/complete -> finish serving
router.patch('/:queueId/tokens/:tokenId/complete', async (req, res) => {
  const data = readData();
  const queue = getOwnedQueue(data, req.params.queueId, req.manager.id);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });

  const token = data.tokens.find((t) => t.id === req.params.tokenId && t.queueId === queue.id);
  if (!token || token.status !== 'serving') {
    return res.status(400).json({ error: 'Only a token currently being served can be completed' });
  }

  token.status = 'completed';
  token.completedAt = new Date().toISOString();
  logEvent(data, queue.id, token.id, 'completed');
  await writeData(data);

  res.json({ token });
});

// PATCH /api/queues/:queueId/tokens/:tokenId/cancel
router.patch('/:queueId/tokens/:tokenId/cancel', async (req, res) => {
  const data = readData();
  const queue = getOwnedQueue(data, req.params.queueId, req.manager.id);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });

  const token = data.tokens.find((t) => t.id === req.params.tokenId && t.queueId === queue.id);
  if (!token || !['waiting', 'serving'].includes(token.status)) {
    return res.status(400).json({ error: 'Token cannot be cancelled' });
  }

  const wasWaiting = token.status === 'waiting';
  token.status = 'cancelled';
  token.cancelledAt = new Date().toISOString();
  logEvent(data, queue.id, token.id, 'cancelled', { fromStatus: wasWaiting ? 'waiting' : 'serving' });
  await writeData(data);

  res.json({ token });
});

module.exports = router;
