# Backend handover (P2)

Owner: Hatim · Last update: 24 Dec 2026 · Branch: `feature/p2-accounts-xp-leaderboard` (PR #9)

This page explains what the backend can do, what is still missing, and how the frontend
can use it. The full API details (all fields and error codes) are in
[`contracts/api.md`](../contracts/api.md). You can also try every endpoint in the browser
at <http://localhost:8000/docs> while the backend is running.

## 1. Start in 3 commands

From the repository root (details and Windows commands: "How to run the demo" in the
[README](../README.md)):

```sh
.venv/bin/pip install -r backend/requirements.txt
.venv/bin/python -m backend.app.seed --reset      # database + all islands
.venv/bin/uvicorn backend.app.main:app --port 8000
```

Run the tests with `pytest` (68 tests: backend + learning engine).

## 2. What is done

| Feature | What it does | Status |
|---|---|---|
| Server | FastAPI app, allows the frontend on port 5173 (CORS) | ✅ in `main` |
| Database | SQLite file `backend/knowledge_islands.db` (not in git) | ✅ in `main` |
| Answer checking | Uses Oussama's `learning_engine.evaluate_answer()`; the correct answer is never sent to the browser | ✅ in `main` |
| Content import | Loads `content/islandN/` (questions + rubrics) into the database | ✅ in `main` |
| One setup command | `python -m backend.app.seed [--reset]` loads all islands | ✅ PR #9 |
| Player accounts | Register, login, logout; passwords stored as salted hashes | ✅ PR #9 |
| Saved progress | Solved questions and finished islands per player, on every device | ✅ PR #9 |
| XP and levels | XP for correct answers, island bonus, a level every 50 XP | ✅ PR #9 |
| Leaderboard | Players sorted by XP, with shared ranks and "my rank" | ✅ PR #9 |
| Guests | The game also works without login (feedback, but no XP) | ✅ PR #9 |

## 3. API overview

"Login" = send the header `Authorization: Bearer <token>`.

| Method | Path | Login? | What it is for |
|---|---|---|---|
| GET | `/api/health` | no | Is the backend running? → `{"status": "ok"}` |
| POST | `/api/auth/register` | no | Create account → `{token, player}` |
| POST | `/api/auth/login` | no | Log in → `{token, player}` |
| POST | `/api/auth/logout` | yes | Log out (token stops working) |
| GET | `/api/auth/me` | yes | Who is logged in? |
| GET | `/api/missions` | no | List of all islands (id, title, number of questions) |
| GET | `/api/missions/{id}` | no | One island with its questions (no answers) |
| POST | `/api/attempts` | optional | Send an answer → right/wrong, feedback, `xpEarned`, `levelUp`, `stats` |
| GET | `/api/missions/{id}/attempts` | optional | Saved answers for one island (logged in: only your own) |
| GET | `/api/players/me/progress` | yes | XP, level, solved questions and finished islands |
| GET | `/api/leaderboard?limit=10` | no (optional) | Top players; with login also your own rank |

Island ids: `foundations-island` (1), `design-island` (2), `portrait-island` (3),
`atlas-island` (4).

### Example for the frontend (TypeScript)

```ts
const API = 'http://localhost:8000/api'

// Log in (or use /auth/register with the same body) and keep the token.
const res = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username, password }),
})
if (!res.ok) throw new Error((await res.json()).detail)
const { token, player } = await res.json()
localStorage.setItem('token', token)

// Every later request: add the token.
const authHeaders = { Authorization: `Bearer ${localStorage.getItem('token')}` }

// Send an answer (no playerId needed - the token says who it is).
const answer = await fetch(`${API}/attempts`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...authHeaders },
  body: JSON.stringify({ challengeId: 'SG-006', selectedOptionId: 'b' }),
}).then((r) => r.json())
// answer.isCorrect, answer.feedbackMessage, answer.xpEarned, answer.levelUp, answer.stats.level

// If any request returns 401: delete the token and show the login screen.
```

## 4. How XP and progress work

- Progress is **calculated from the saved answers**. The frontend only has to send answers
  with the token; there is no extra "save progress" call.
- A question is **solved** when it was answered correctly once. An island is **finished**
  when all its questions are solved.

| What | XP |
|---|---|
| Correct on the first try | +10 |
| Correct after a mistake | +5 |
| Already solved question again | 0 |
| Island finished | +20 bonus |
| Level | +1 for every 50 XP (level 1 = 0 XP) |

All numbers are in one place: `backend/app/services/progression.py`.
For an XP bar: `(xp - levelStartXp) / (nextLevelXp - levelStartXp)`.

## 5. What is still missing

### Backend (needs Hatim and/or Oussama)

| Missing | Notes |
|---|---|
| Sorting, matching, find-the-mistake | The database and `POST /api/attempts` only support one selected option. Needs a new answer format, a rubric format (P4) and scoring in the learning engine (P3). Agree the JSON format first. |
| Boss per island | Needs a way to mark a mission or challenge as "boss" and a pass rule (e.g. 3 of 4 correct). |
| AI tutor (hints) | No endpoint yet. Plan: `POST /api/tutor/hint`; the AI key must stay on the server, with written hints as a fallback. |
| Island 5 | `seed` loads every `content/islandN/` folder, but a new island also needs a mission id in `backend/app/import_island_content.py`. |
| Island order | `GET /api/missions` and progress are sorted by mission id (alphabetical), not by island number. |
| Login protection | No limit on wrong password tries. OK for the demo, not for a real deployment. |
| Database changes | No migration tool. New tables are created automatically, but a **changed** table needs `seed --reset` (deletes players). |

### Frontend (Nourhen) – to use the new backend

- [ ] Login / register screen; keep the token in `localStorage`
- [ ] Send the token with every request (one shared `api.ts` instead of two copies of `fetch`)
- [ ] Show `+xpEarned XP` and a level-up message after an answer
- [ ] XP bar and level (from `stats`)
- [ ] Use `GET /api/players/me/progress` → `completed` instead of the `localStorage` keys like
      `design-island-complete`
- [ ] Leaderboard page (`GET /api/leaderboard`)

### Content (Aicha)

- After changing anything in `content/`, run `python3 content/validate_content.py` and then
  `python -m backend.app.seed` so the database has the same questions as the frontend.
- The frontend reads questions from `content/` and the backend checks answers from the
  database: **question ids must stay the same** in both, or answers fail with "not found".

## 6. Where the code is

```
backend/app/
  main.py                    starts the app, registers all routers
  models.py                  database tables (missions, challenges, attempts, players, login_sessions)
  schemas.py                 JSON formats of the API
  seed.py                    one command: tables + all islands
  import_island_content.py   converts content/islandN/ into the import format (by Nourhen)
  routers/                   endpoints: auth, missions, attempts, players, leaderboard, health
  services/auth.py           passwords, tokens, "who is logged in"
  services/progression.py    progress, XP and level rules
  services/evaluation.py     calls the learning engine
backend/tests/               pytest tests (in-memory database, the real one is never touched)
```

Questions? Ask Hatim.
