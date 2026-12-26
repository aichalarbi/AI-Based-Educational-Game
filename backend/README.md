# Backend – Knowledge Islands

FastAPI + Pydantic + SQLAlchemy + SQLite. Owner: P2 (Backend & Datenbank).

## Struktur

```
backend/
  app/
    main.py        FastAPI-App, CORS, Router-Registrierung
    config.py      Einstellungen (Umgebungsvariablen mit Präfix KI_)
    db.py          Engine, Session, Base, init_db()
    models.py      SQLAlchemy-Tabellen
    schemas.py     Pydantic-Modelle (API-Vertrag, siehe contracts/)
    init_db.py     Schema anlegen
    import_content.py  Challenge-JSON in die DB importieren
    routers/       Endpunkte (health, missions, attempts)
    services/      Inhaltsimport, Adapter zur learning_engine
  sample_content/  BEISPIEL-Inhalte (Platzhalter, echte Inhalte liefert P4)
  tests/           pytest
```

## Installation

Voraussetzung: Python ≥ 3.9. Alle Befehle im **Repository-Root** ausführen.

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
```

## Starten

```sh
python -m backend.app.init_db            # optional – passiert auch beim Start automatisch
uvicorn backend.app.main:app --reload --port 8000
```

- Health-Check: <http://localhost:8000/api/health> → `{"status": "ok"}`
- Interaktive API-Doku: <http://localhost:8000/docs>

API-Format: [contracts/api.md](../contracts/api.md).

### Alles auf einmal (Demo)

```sh
python -m backend.app.seed            # Tabellen anlegen + alle Inseln aus content/ laden
python -m backend.app.seed --reset    # vorher ALLE Daten löschen (Spieler, Antworten)
```

Anleitung für die ganze Demo: Abschnitt "How to run the demo" im Haupt-README.

### Inhalte importieren

```sh
python -m backend.app.import_content backend/sample_content/EXAMPLE_missions.json
```

Danach z. B. <http://localhost:8000/api/missions/example-mission-1>.
Die Datei enthält nur **Platzhalter**; echte, geprüfte Inhalte liefert P4 im selben Format.

### Bewertung (learning_engine)

Das Backend bewertet nicht selbst, sondern ruft `learning_engine.evaluate_answer()` (P3, Ordner
`learning_engine/` im Repository-Root) auf – siehe `app/services/evaluation.py`. Deshalb das
Backend immer aus dem **Repository-Root** starten.

Die SQLite-Datei liegt standardmäßig unter `backend/knowledge_islands.db` (nicht im Git).

### Konfiguration

| Variable          | Standard                                         |
|-------------------|--------------------------------------------------|
| `KI_DATABASE_URL` | `sqlite:///<repo>/backend/knowledge_islands.db`  |
| `KI_CORS_ORIGINS` | `["http://localhost:5173","http://127.0.0.1:5173"]` (JSON-Liste) |

## Tests

```sh
pytest
```

Die Tests nutzen eine In-Memory-SQLite-Datenbank und verändern die lokale DB-Datei nicht.
