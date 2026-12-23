from backend.tests.conftest import register

MISSION = "example-mission-1"
PROGRESS = "/api/players/me/progress"


def answer(client, headers, challenge, option):
    headers = headers or {}
    response = client.post(
        "/api/attempts",
        json={"challengeId": challenge, "selectedOptionId": option},
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def mission_progress(client, headers):
    body = client.get(PROGRESS, headers=headers).json()
    return body, next(m for m in body["missions"] if m["missionId"] == MISSION)


def test_list_missions(seeded_client):
    response = seeded_client.get("/api/missions")
    assert response.status_code == 200
    assert response.json() == [
        {
            "id": MISSION,
            "title": "[BEISPIEL] Lernen vs. Engagement",
            "description": response.json()[0]["description"],
            "challengeCount": 2,
        }
    ]


def test_progress_needs_login(seeded_client):
    assert seeded_client.get(PROGRESS).status_code == 401


def test_new_player_has_no_progress(seeded_client):
    headers, player = register(seeded_client)
    body, mission = mission_progress(seeded_client, headers)
    assert body["player"]["id"] == player["id"]
    assert body["completedMissions"] == 0
    assert body["solvedChallenges"] == 0
    assert mission == {
        "missionId": MISSION,
        "title": "[BEISPIEL] Lernen vs. Engagement",
        "totalChallenges": 2,
        "solvedChallengeIds": [],
        "attempts": 0,
        "correctAttempts": 0,
        "completed": False,
        "xp": 0,
    }
    assert body["stats"] == {"xp": 0, "level": 1, "levelStartXp": 0, "nextLevelXp": 50}


def test_progress_counts_solved_challenges_once(seeded_client):
    headers, _ = register(seeded_client)
    answer(seeded_client, headers, "example-challenge-1", "A")  # wrong
    answer(seeded_client, headers, "example-challenge-1", "B")  # right
    answer(seeded_client, headers, "example-challenge-1", "B")  # right again, no change
    _, mission = mission_progress(seeded_client, headers)
    assert mission["solvedChallengeIds"] == ["example-challenge-1"]
    assert mission["attempts"] == 3
    assert mission["correctAttempts"] == 2
    assert mission["completed"] is False


def test_mission_completed_when_all_solved(seeded_client):
    headers, _ = register(seeded_client)
    answer(seeded_client, headers, "example-challenge-1", "B")
    answer(seeded_client, headers, "example-challenge-2", "A")
    body, mission = mission_progress(seeded_client, headers)
    assert mission["completed"] is True
    assert body["completedMissions"] == 1
    assert body["solvedChallenges"] == 2


def test_progress_is_per_player_and_survives_new_login(seeded_client):
    headers, _ = register(seeded_client)
    other_headers, _ = register(seeded_client, username="aicha")
    answer(seeded_client, headers, "example-challenge-1", "B")
    answer(seeded_client, None, "example-challenge-2", "A")  # guest, not counted

    _, other = mission_progress(seeded_client, other_headers)
    assert other["solvedChallengeIds"] == []

    # Log in again (new token, e.g. other device): progress is still there.
    login = seeded_client.post(
        "/api/auth/login", json={"username": "hatim", "password": "secret-pass-1"}
    ).json()
    _, mine = mission_progress(seeded_client, {"Authorization": f"Bearer {login['token']}"})
    assert mine["solvedChallengeIds"] == ["example-challenge-1"]
