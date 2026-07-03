# QueueBoard — Queue Management Application

A full-stack queue management app built for the Rugas Team assignment. A manager
logs in, creates queues (one per counter/desk/service line), adds people as
tokens, reorders them, calls the next person for service, and tracks live
analytics on wait times and queue length.

## Features

1. **Manager login** — register/sign in with a username + password (JWT auth).
2. **Create queues** — each queue has a name and belongs to the manager who
   created it (managers only see their own queues).
3. **Add tokens** — adding a person creates a token that joins the back of the
   queue with an optional note.
4. **Live queue list** — waiting tokens are shown in order, with time-waiting
   for each.
5. **Reorder tokens** — move any waiting token up or down with one click.
6. **Assign for service** — a single button calls the token at the top of the
   queue into the "Now Serving" slot (only one token can be in service per
   queue at a time, which keeps the flow realistic for a single counter).
7. **Cancel a token** — cancel from the waiting list or while it's being
   served.
8. **Analytics dashboard** — average wait time, average service time, queue
   length trend over time, today's totals, and a per-queue breakdown table,
   all backed by real charts.

## Tech stack

| Layer     | Choice                                                              |
|-----------|----------------------------------------------------------------------|
| Backend   | Node.js + Express, JWT auth (`jsonwebtoken`), password hashing (`bcryptjs`) |
| Data      | A small JSON-file datastore (`backend/db.js`) — no native DB driver, so `npm install` never needs a compiler. Swappable for Postgres/Mongo later without touching route logic. |
| Frontend  | React 19 + Vite, React Router, Tailwind CSS v4 (custom design tokens), Recharts for charts |

## Project structure

```
queue-management-app/
├── backend/
│   ├── server.js            # Express app entry point
│   ├── db.js                # JSON file datastore helper
│   ├── middleware/auth.js   # JWT verification middleware
│   └── routes/
│       ├── auth.js          # register / login
│       ├── queues.js        # create / list / get / delete queues
│       ├── tokens.js        # add / move / assign / complete / cancel tokens
│       └── analytics.js     # dashboard + per-queue stats
└── frontend/
    └── src/
        ├── api.js                 # fetch wrapper for the backend
        ├── context/AuthContext.jsx
        ├── components/            # TopBar, SplitFlap ticket display, ProtectedRoute
        └── pages/
            ├── Login.jsx / Register.jsx
            ├── Queues.jsx          # queue list + create
            ├── QueueDetail.jsx     # the main queue-management screen
            └── Dashboard.jsx       # analytics charts
```

## How the queue logic works

- Every token has a `status`: `waiting → serving → completed`, or `cancelled`
  from either of the first two states.
- Waiting tokens carry a `position` integer. Moving up/down simply swaps
  `position` with the neighboring token — O(1) and always keeps a strict
  order.
- **Assign for service** only succeeds on the token that is currently at the
  top of the waiting list, and only if no other token in that queue is
  already `serving`. This models a single physical counter; completing or
  cancelling the current token frees it up again.
- Every status change is also appended to an `events` log
  (`created`, `serving_started`, `completed`, `cancelled`). The analytics
  endpoints replay that log to reconstruct **queue length over time** and
  compute **average wait/service time**, rather than relying on live-only
  snapshots.

## Running it locally

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # edit JWT_SECRET if you like
npm start                 # http://localhost:4000
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env      # points VITE_API_URL at the backend
npm run dev                # http://localhost:5173
```

Open `http://localhost:5173`, click **Create an account**, register a
manager, and start creating queues.

### Production build

```bash
cd frontend
npm run build      # outputs static files to frontend/dist
npm run preview    # serve the production build locally
```

## Design notes

The UI takes its visual language from a physical ticket-counter / departure
board: a dark counter with an amber "Now Serving" split-flap readout (the
signature element), warm paper background for the working area, and a
monospace face for ticket numbers and stats so they read like a real display
board rather than generic UI text.

## Known simplifications (by design, given the assignment scope)

- Data is stored in a single JSON file rather than a full relational
  database — perfectly fine for the assignment and demo, but the persistence
  layer (`backend/db.js`) is isolated behind a small API so it could be
  swapped for Postgres/MongoDB without touching any route logic.
- Only one token can be "in service" per queue at a time (single counter
  model). Multi-counter support would mean adding a `counter` field to tokens
  — a natural next step.
- No password reset flow; out of scope for the assignment brief.

## Pushing this to GitHub

```bash
cd queue-management-app
git init
git add .
git commit -m "Full-stack queue management app"
git branch -M main
git remote add origin <your-empty-github-repo-url>
git push -u origin main
```
