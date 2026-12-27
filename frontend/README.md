# Knowledge Islands frontend

Knowledge Islands is an educational game built with React, TypeScript, and Vite. The frontend contains the island hub, Foundations Island introduction, and the Design Island learning journey.

## Run locally

Use Node.js and npm, then run these commands from this `frontend` directory:

```bash
npm install
npm run dev
```

Open the local address printed by Vite, usually `http://localhost:5173/`.

## Backend challenge setup

Story dialogue and lessons stay in the frontend content files. Student-facing challenge titles, prompts, and options load from the backend API, while answer rubrics remain server-side. From the repository root, install the backend requirements, import each island's challenge content, and start the API:

```bash
python -m pip install -r backend/requirements.txt
python -m backend.app.import_island_content 1
python -m backend.app.import_island_content 2
python -m backend.app.import_island_content 3
python -m backend.app.import_island_content 4
python -m uvicorn backend.app.main:app --reload --port 8000
```

Then start the frontend as described above. If the backend is offline or an island mission has not been imported, its challenge screen shows an error; story and lesson screens remain available. The frontend never receives answer rubrics. Completing an island stores unlock progress locally.

## Accounts, XP, and leaderboard

The account page supports login and registration. Guests can keep playing without an account. When signed in, the frontend sends the session token with requests, shows XP and levels, and reads saved progress and leaderboard entries from the API. These screens require the account, progress, and leaderboard endpoints from backend PR #9.

For a deployed backend, set `VITE_API_BASE_URL` in the frontend environment to its API base URL. It defaults to `http://localhost:8000/api` for local development.

Useful project commands:

```bash
npm run build
npm run lint
npm run preview
```

## Frontend structure

```text
src/
  components/
    ArchivistCharacter.tsx   Archivist portrait and animated mouth
    IslandHub.tsx            Island selection and progression screen
    IslandHub.css            Island hub styles
    IslandMap.tsx            Foundations Island story and voice controls
    IslandMap.css            Foundations Island scene styles
    DesignIsland.tsx         Island 2 story, lessons, and challenge flow
    DesignIsland.css         Island 2 screen styles
  data/
    islands.ts               Island titles, descriptions, status, position, and artwork
  content/
    foundationsStory.ts      Foundations Island dialogue
    designIsland.ts          Island 2 story and lesson data imports plus API mission id
  App.tsx                    Selects the active island screen and stores completion
  App.css                    Styles for islands whose experiences are not ready yet
  index.css                  Global reset, fonts, and shared layout styles
  main.tsx                   React application entry point
public/
  favicon.svg                Knowledge Islands browser icon
  images/                    Island scene and Archivist artwork
```

Vite, TypeScript, and ESLint settings are kept in the root of `frontend/`. Hub metadata lives in `src/data/`; story and lesson content stays outside UI components in `src/content/` and the repository-level `content/` folder.

`backend/app/import_island_content.py` maps each island's lesson, challenge, and rubric files into the backend's student-safe mission API format. Re-run the import for an island after its lessons, challenges, or rubrics change.
