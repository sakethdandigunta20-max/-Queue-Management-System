const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { readData, writeData, nextId } = require('../db');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register  { username, password }
router.post('/register', async (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }
  if (username.trim().length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters' });
  }
  if (password.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters' });
  }

  const data = readData();
  const exists = data.managers.find(
    (m) => m.username.toLowerCase() === username.trim().toLowerCase()
  );
  if (exists) {
    return res.status(409).json({ error: 'Username already taken' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const manager = {
    id: nextId('mgr'),
    username: username.trim(),
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  data.managers.push(manager);
  await writeData(data);

  const token = jwt.sign({ id: manager.id, username: manager.username }, JWT_SECRET, {
    expiresIn: '7d',
  });

  res.status(201).json({ token, manager: { id: manager.id, username: manager.username } });
});

// POST /api/auth/login  { username, password }
router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const data = readData();
  const manager = data.managers.find(
    (m) => m.username.toLowerCase() === username.trim().toLowerCase()
  );
  if (!manager) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  const valid = await bcrypt.compare(password, manager.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  const token = jwt.sign({ id: manager.id, username: manager.username }, JWT_SECRET, {
    expiresIn: '7d',
  });

  res.json({ token, manager: { id: manager.id, username: manager.username } });
});

module.exports = router;
