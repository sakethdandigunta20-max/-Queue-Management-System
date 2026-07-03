// Simple file-based JSON datastore.
// Chosen deliberately over a native-binding SQLite driver so the project
// installs and runs anywhere with zero build tools / compilers required
// (just `npm install`). Good enough for the scale of this assignment.

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');

const DEFAULT_DATA = {
  managers: [],   // { id, username, passwordHash, createdAt }
  queues: [],     // { id, managerId, name, createdAt }
  tokens: [],     // { id, queueId, name, note, status, position, createdAt, servingAt, completedAt, cancelledAt }
  events: [],     // { id, queueId, tokenId, type, at }  -- audit log used for analytics trends
};

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_DATA, null, 2));
  }
}

function readData() {
  ensureStore();
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  try {
    return JSON.parse(raw);
  } catch (e) {
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }
}

// Very small write queue so concurrent requests don't clobber the file.
let writeChain = Promise.resolve();
function writeData(data) {
  writeChain = writeChain.then(
    () =>
      new Promise((resolve, reject) => {
        fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), (err) => {
          if (err) reject(err);
          else resolve();
        });
      })
  );
  return writeChain;
}

let idCounter = Date.now();
function nextId(prefix) {
  idCounter += 1;
  return `${prefix}_${idCounter.toString(36)}`;
}

module.exports = { readData, writeData, nextId };
