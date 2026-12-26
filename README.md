# Knowledge Islands

Knowledge Islands is an educational game frontend built with React, TypeScript, and Vite, with a FastAPI backend for checking challenge answers.

## How to run the demo

You need **Python 3.9+** and **Node.js 20.19+ or 22+** (for the frontend, Vite needs it). Run every command from the
**repository root** (the folder with this README). You need two terminals.

**1. One-time setup** (only the first time, or after `requirements.txt` changed)

macOS / Linux:

```sh
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
cd frontend && npm install && cd ..
```

Windows (PowerShell):

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
cd frontend; npm install; cd ..
```

**2. Set up the database and load all islands** (one command)

```sh
.venv/bin/python -m backend.app.seed --reset          # macOS / Linux
.\.venv\Scripts\python.exe -m backend.app.seed --reset   # Windows
```

`--reset` deletes **all** players and answers first, so the demo starts clean. Without
`--reset`, it only loads or updates the islands and keeps players and answers. Run it again
whenever the content in `content/` changes.

**3. Start the backend** (terminal 1)

```sh
.venv/bin/uvicorn backend.app.main:app --port 8000                    # macOS / Linux
.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --port 8000   # Windows
```

Check: <http://localhost:8000/api/health> shows `{"status":"ok"}`.
All API endpoints can be tried at <http://localhost:8000/docs>.

**4. Start the frontend** (terminal 2)

```sh
cd frontend
npm run dev
```

Open <http://localhost:5173>.

**Before the demo – checklist**

- [ ] `pytest` shows all tests passing
- [ ] `python3 content/validate_content.py` shows `PASSED`
- [ ] `seed --reset` was run on the demo laptop
- [ ] Backend health check is `ok`, frontend opens, one answer can be submitted
- [ ] If the game says "The answer service is offline": the backend (step 3) is not running

## Run locally

From the repository root, install frontend dependencies and start Vite:

```powershell
cd frontend
npm install
npm run dev
```

In a second terminal, install backend dependencies and start the API. Run these commands from the **repository root** (not from `backend/`), so the backend can find the `learning_engine` package.

Windows (PowerShell):

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload --port 8000
```

macOS / Linux:

```sh
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
.venv/bin/uvicorn backend.app.main:app --reload --port 8000
```

## Import challenge content

The story, lesson, and student-facing challenge files are loaded by the frontend from the root `content/` folder. Rubrics and answer keys are only read by the backend importer.

The easiest way is to load all islands at once: `python -m backend.app.seed` (see "How to run the demo"). To import a single island, use the root virtual environment:

```powershell
.\.venv\Scripts\python.exe -m backend.app.import_island_content 1
.\.venv\Scripts\python.exe -m backend.app.import_island_content 2
.\.venv\Scripts\python.exe -m backend.app.import_island_content 3
.\.venv\Scripts\python.exe -m backend.app.import_island_content 4
```

The previous Island 2 command remains available: `.\.venv\Scripts\python.exe -m backend.app.import_island2`.

## Frontend structure

- `frontend/src/App.tsx` selects the active island and stores completion in browser local storage.
- `frontend/src/components/` contains the island hub and learning experiences.
- `frontend/src/content/` connects each island's authored JSON to the shared learning experience. Keep learning content in root `content/islandN/`, not inside UI components.
- `frontend/src/data/islands.ts` contains the island map labels and presentation metadata.
- `backend/app/import_island_content.py` imports challenge prompts and private rubrics into the API database.
- `backend/app/` contains the API and answer checking logic.

## Progression and content

All four islands can be opened independently. Completion is stored in this browser, so it does not sync across devices. The content JSON files are still authored drafts and should be updated in `content/`; the UI reads the scene, lesson, and challenge fields from those files.
