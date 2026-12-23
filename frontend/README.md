# Knowledge Islands frontend

Knowledge Islands is an educational game built with React, TypeScript, and Vite. The frontend contains the island hub, Foundations Island introduction, and the Design Island learning journey.

## Run locally

Use Node.js and npm, then run these commands from this `frontend` directory:

```bash
npm install
npm run dev
```

Open the local address printed by Vite, usually `http://localhost:5173/`.

## Island 2 backend setup

The Island 2 story, lessons, and student-facing challenge options load from `content/island2/` in the frontend. The FastAPI backend is needed only to check answers. From the repository root, install the backend requirements, import the Island 2 content, and start the API:

```bash
python -m pip install -r backend/requirements.txt
python -m backend.app.import_island2
python -m uvicorn backend.app.main:app --reload --port 8000
```

Then start the frontend as described above. The first island must be completed to unlock Design Island. If the backend is offline, the story, lessons, and questions still display, but answer checking will wait until the API is available. The frontend does not load answer rubrics. Completing the island stores progress locally and unlocks Island 3.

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

`backend/app/import_island2.py` maps the Island 2 challenge and rubric files into the backend's student-safe mission API format. Re-run it after Island 2 challenge or rubric content changes.
