# Knowledge Islands

Knowledge Islands is an educational game frontend built with React, TypeScript, and Vite, with a FastAPI backend for checking challenge answers.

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

The story, lesson, and student-facing challenge files are loaded by the frontend from the root `content/` folder. Rubrics and answer keys are only read by the backend importer. From the repository root, import an island's grading content with the root virtual environment:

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
