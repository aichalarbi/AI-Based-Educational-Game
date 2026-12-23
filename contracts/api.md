# Knowledge Islands – REST API (Backend ↔ Frontend)

Stand: M1 · Owner: P2 · Basis-URL lokal: `http://localhost:8000/api`

- JSON, Feldnamen in **camelCase**.
- Fehler haben immer die Form `{"detail": ...}` (FastAPI-Standard).
- Interaktive, automatisch generierte Doku: `http://localhost:8000/docs`.
- Studenten sehen **nie** Lösungsschlüssel/Rubric. Bewertet wird ausschließlich serverseitig
  über `learning_engine.evaluate_answer()` (P3).

## `GET /api/health`

`200` → `{"status": "ok"}`

## Login and player accounts (M2)

*(Written in English so the whole team can use it.)*

A player registers or logs in and gets a **token**. The frontend saves it (e.g. in
`localStorage`) and sends it with **every** request in this header:

```
Authorization: Bearer <token>
```

A token is valid for 30 days or until logout. Without a token the game still works as a
guest (old behaviour). If a token is sent but wrong or expired, the answer is `401`;
the frontend should then delete the token and show the login screen.

### `POST /api/auth/register`

Request: `{"username": "Hatim", "password": "secret-pass-1"}`

- `username`: 3–30 characters, only letters, digits, `_` and `-`.
  Unique, ignoring upper/lower case.
- `password`: 8–128 characters. Stored only as a salted hash.

Response `201` (the player is logged in right away):

```json
{
  "token": "x3Q…",
  "player": {"id": "9f2c…", "username": "Hatim", "createdAt": "2026-12-23T10:00:00Z"}
}
```

| Status | Meaning |
|--------|---------|
| 201 | Account created, logged in |
| 409 | Username already taken |
| 422 | Username or password does not follow the rules |

### `POST /api/auth/login`

Same request and response as register, status `200`.
`401` with `{"detail": "Wrong username or password."}` if the login is wrong
(same message for unknown user and wrong password).

### `POST /api/auth/logout`

Needs the token. `204`, no body. The token stops working.

### `GET /api/auth/me`

Needs the token. `200` → the `player` object from above. `401` if not logged in.

### Login and attempts

- `POST /api/attempts` with a token: the attempt is saved for the logged-in player
  (`playerId` in the response is the player's id). Do **not** send `playerId` in the body.
- Without a token: like before (guest). The `playerId` of a registered player cannot be used
  without its token (`401`); with another player's token it is `403`.
- `GET /api/missions/{missionId}/attempts` with a token returns only your own attempts.
  Without a token, only guest attempts are shown.

## Progress (M2)

### `GET /api/missions`

All missions (islands), without questions. No login needed.

```json
[{"id": "foundations-island", "title": "…", "description": "…", "challengeCount": 5}]
```

Mission ids from `import_island_content`: island 1 = `foundations-island`,
2 = `design-island`, 3 = `portrait-island`, 4 = `atlas-island`.

### `GET /api/players/me/progress`

Needs the token (`401` without). Progress is **calculated from the saved attempts**, so the
frontend does not need to save anything extra: just send answers with the token.

- A challenge is **solved** once it was answered correctly.
- A mission is **completed** when all its challenges are solved.

```json
{
  "player": {"id": "9f2c…", "username": "Hatim", "createdAt": "…"},
  "completedMissions": 1,
  "solvedChallenges": 6,
  "missions": [
    {
      "missionId": "design-island",
      "title": "The Architect's Secret",
      "totalChallenges": 4,
      "solvedChallengeIds": ["SG-006"],
      "attempts": 3,
      "correctAttempts": 1,
      "completed": false
    }
  ]
}
```

Each mission also has `"xp"`, and the response has `"stats"` (see XP and levels below).

Frontend idea: use `completed` instead of the `localStorage` keys like
`design-island-complete`, so progress works on every device after login.

## XP and levels (M2)

Only logged-in players get XP. The rules are in `backend/app/services/progression.py`:

| What | XP |
|------|----|
| Challenge solved on the first try | +10 |
| Challenge solved after a mistake | +5 |
| Already solved challenge answered again | 0 |
| Mission (island) completed | +20 bonus |
| Level | every 50 XP = +1 level (level 1 starts at 0 XP) |

The **stats** object (in `/api/players/me/progress` and in `POST /api/attempts`):

```json
{"xp": 65, "level": 2, "levelStartXp": 50, "nextLevelXp": 100}
```

For an XP bar: `(xp - levelStartXp) / (nextLevelXp - levelStartXp)`.

**`POST /api/attempts`** now returns three more fields:

```json
{"…": "same fields as before", "xpEarned": 10, "levelUp": false,
 "stats": {"xp": 10, "level": 1, "levelStartXp": 0, "nextLevelXp": 50}}
```

- `xpEarned`: XP from this answer (including the island bonus). Show e.g. "+10 XP".
- `levelUp`: `true` if this answer reached a new level. Show a level-up message.
- `stats`: `null` for guests (no token).

## Leaderboard (M2)

### `GET /api/leaderboard?limit=10`

No login needed. `limit`: 1–100 (default 10). Only registered players, never guests.
Sorted by XP, then by completed missions. Equal scores share a rank (1, 2, 2, 4).
If a token is sent, `me` is your own entry (also when you are not in the top list).

```json
{
  "entries": [
    {"rank": 1, "username": "Aicha", "xp": 55, "level": 2, "completedMissions": 1},
    {"rank": 2, "username": "Hatim", "xp": 10, "level": 1, "completedMissions": 0}
  ],
  "me": {"rank": 2, "username": "Hatim", "xp": 10, "level": 1, "completedMissions": 0},
  "totalPlayers": 2
}
```

## `GET /api/missions/{missionId}`

Mission mit ihren Challenges in Reihenfolge – ohne Lösung.

```json
{
  "id": "example-mission-1",
  "title": "[BEISPIEL] Lernen vs. Engagement",
  "description": "…",
  "challenges": [
    {
      "id": "example-challenge-1",
      "conceptId": "example-concept-learning-evidence",
      "title": "[BEISPIEL] Lernnachweis",
      "prompt": "Welche Beobachtung zeigt …?",
      "options": [
        {"id": "A", "text": "…"},
        {"id": "B", "text": "…"}
      ]
    }
  ]
}
```

| Status | Bedeutung |
|--------|-----------|
| 200 | OK |
| 404 | Mission unbekannt |

## `POST /api/attempts`

Antwort einreichen. Wird bewertet und gespeichert.

Request:

```json
{"challengeId": "example-challenge-1", "selectedOptionId": "A", "playerId": "player-1"}
```

| Feld | Typ | Pflicht |
|------|-----|---------|
| `challengeId` | string, nicht leer | ja |
| `selectedOptionId` | string, nicht leer | ja |
| `playerId` | string (1–100 Zeichen) | nein – bis es Login gibt, vom Frontend frei gewählt (z. B. in `localStorage`) |

Weitere Felder sind nicht erlaubt (→ 422).

Response `201`:

```json
{
  "id": 1,
  "challengeId": "example-challenge-1",
  "playerId": "player-1",
  "selectedOptionId": "A",
  "isCorrect": false,
  "feedbackCode": "REVIEW_CONCEPT",
  "feedbackMessage": "Noch nicht. Abzeichen und Spielhäufigkeit messen Engagement, nicht Lernen.",
  "nextAction": "review",
  "createdAt": "2026-11-26T10:15:00.123456Z"
}
```

- `nextAction`: `"continue"` (richtig) oder `"review"` (falsch).
- `feedbackMessage` kommt aus den Inhalten (P4); `""`, falls für den Code kein Text hinterlegt ist.
- Die richtige Option wird bei falscher Antwort **nicht** verraten.
- `createdAt`: ISO 8601, UTC.

| Status | Bedeutung |
|--------|-----------|
| 201 | Versuch bewertet und gespeichert |
| 404 | Challenge unbekannt |
| 422 | Body ungültig (fehlende/falsche Felder) **oder** Option gehört nicht zur Challenge |
| 500 | Inhalt der Challenge fehlerhaft (Rubric kaputt) |

## `GET /api/missions/{missionId}/attempts?playerId=…`

Alle gespeicherten Versuche zu den Challenges dieser Mission, älteste zuerst (für den Zustand
nach Neuladen). `playerId` ist optional und filtert. Elemente haben dasselbe Format wie die
Response von `POST /api/attempts`. `404`, wenn die Mission unbekannt ist.

---

## Inhaltsformat für den Import (P4 → Backend)

Wird **nicht** über die API ausgeliefert, sondern per Kommando in die DB importiert:

```sh
python -m backend.app.import_content pfad/zur/datei.json
```

Import ist idempotent (Upsert über `id`). Beispiel: `backend/sample_content/EXAMPLE_missions.json`.

```json
{
  "missions": [
    {
      "id": "mission-id",
      "title": "…",
      "description": "…",
      "challenges": [
        {
          "id": "challenge-id",
          "conceptId": "concept-id",
          "title": "…",
          "prompt": "…",
          "options": [{"id": "A", "text": "…"}, {"id": "B", "text": "…"}],
          "rubric": {
            "correctOptionId": "B",
            "correctFeedbackCode": "CORRECT",
            "incorrectFeedbackCode": "REVIEW_CONCEPT"
          },
          "feedbackMessages": {"CORRECT": "…", "REVIEW_CONCEPT": "…"}
        }
      ]
    }
  ]
}
```

- Mindestens 2 Optionen, Options-IDs eindeutig, `correctOptionId` muss eine der Optionen sein.
- Die Reihenfolge in `challenges` bestimmt die Reihenfolge in der Mission.
- Das Backend speichert daraus die Rubric im Format von P3:
  `{valid_option_ids, correct_option_id, correct_feedback_code, incorrect_feedback_code}`.
