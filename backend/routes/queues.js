const express = require('express');
const { readData, writeData, nextId } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

function serializeQueue(queue, tokens) {
  const queueTokens = tokens.filter((t) => t.queueId === queue.id);
  const waiting = queueTokens.filter((t) => t.status === 'waiting').length;
  const serving = queueTokens.filter((t) => t.status === 'serving').length;
  return {
    id: queue.id,
    name: queue.name,
    createdAt: queue.createdAt,
    waitingCount: waiting,
    servingCount: serving,
  };
}

// GET /api/queues  -> list queues belonging to the manager
router.get('/', (req, res) => {
  const data = readData();
  const queues = data.queues
    .filter((q) => q.managerId === req.manager.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((q) => serializeQueue(q, data.tokens));
  res.json({ queues });
});

// POST /api/queues  { name }
router.post('/', async (req, res) => {
  const { name } = req.body || {};
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Queue name is required' });
  }

  const data = readData();
  const queue = {
    id: nextId('q'),
    managerId: req.manager.id,
    name: name.trim(),
    createdAt: new Date().toISOString(),
  };
  data.queues.push(queue);
  await writeData(data);

  res.status(201).json({ queue: serializeQueue(queue, data.tokens) });
});

// GET /api/queues/:id -> queue detail + its tokens (ordered)
router.get('/:id', (req, res) => {
  const data = readData();
  const queue = data.queues.find((q) => q.id === req.params.id && q.managerId === req.manager.id);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });

  const tokens = data.tokens
    .filter((t) => t.queueId === queue.id && t.status !== 'cancelled' && t.status !== 'completed')
    .sort((a, b) => a.position - b.position);

  const history = data.tokens
    .filter((t) => t.queueId === queue.id && (t.status === 'cancelled' || t.status === 'completed'))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 25);

  res.json({ queue: serializeQueue(queue, data.tokens), tokens, history });
});

// DELETE /api/queues/:id -> remove a queue and its tokens
router.delete('/:id', async (req, res) => {
  const data = readData();
  const queue = data.queues.find((q) => q.id === req.params.id && q.managerId === req.manager.id);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });

  data.queues = data.queues.filter((q) => q.id !== queue.id);
  data.tokens = data.tokens.filter((t) => t.queueId !== queue.id);
  data.events = data.events.filter((e) => e.queueId !== queue.id);
  await writeData(data);

  res.json({ success: true });
});

module.exports = router;
