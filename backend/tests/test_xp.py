import pytest

from backend.app.services import progression
from backend.app.services.progression import level_for_xp
from backend.tests.conftest import register


def answer(client, headers, challenge, option):
    response = client.post(
        "/api/attempts",
        json={"challengeId": challenge, "selectedOptionId": option},
        headers=headers or {},
    )
    assert response.status_code == 201
    return response.json()


def total_xp(client, headers):
    return client.get("/api/players/me/progress", headers=headers).json()["stats"]["xp"]


@pytest.mark.parametrize(
    "xp, expected",
    [(0, (1, 0, 50)), (49, (1, 0, 50)), (50, (2, 50, 100)), (249, (5, 200, 250)), (250, (6, 250, 300))],
)
def test_level_for_xp(xp, expected):
    assert level_for_xp(xp) == expected


def test_first_try_gives_full_xp(seeded_client):
    headers, _ = register(seeded_client)
    result = answer(seeded_client, headers, "example-challenge-1", "B")
    assert result["xpEarned"] == 10
    assert result["stats"] == {"xp": 10, "level": 1, "levelStartXp": 0, "nextLevelXp": 50}
    assert result["levelUp"] is False


def test_after_mistake_gives_less_xp(seeded_client):
    headers, _ = register(seeded_client)
    wrong = answer(seeded_client, headers, "example-challenge-1", "A")
    assert wrong["xpEarned"] == 0
    right = answer(seeded_client, headers, "example-challenge-1", "B")
    assert right["xpEarned"] == 5


def test_no_xp_for_answering_a_solved_challenge_again(seeded_client):
    headers, _ = register(seeded_client)
    answer(seeded_client, headers, "example-challenge-1", "B")
    assert answer(seeded_client, headers, "example-challenge-1", "B")["xpEarned"] == 0
    # A wrong answer after solving it does not reduce the XP either.
    answer(seeded_client, headers, "example-challenge-1", "A")
    assert total_xp(seeded_client, headers) == 10


def test_mission_bonus_when_island_completed(seeded_client):
    headers, _ = register(seeded_client)
    answer(seeded_client, headers, "example-challenge-1", "B")
    last = answer(seeded_client, headers, "example-challenge-2", "A")
    assert last["xpEarned"] == 10 + 20
    assert total_xp(seeded_client, headers) == 40
    progress = seeded_client.get("/api/players/me/progress", headers=headers).json()
    assert progress["missions"][0]["xp"] == 40


def test_level_up_is_reported(seeded_client, monkeypatch):
    monkeypatch.setattr(progression, "XP_PER_LEVEL", 15)
    headers, _ = register(seeded_client)
    first = answer(seeded_client, headers, "example-challenge-1", "B")
    assert (first["stats"]["level"], first["levelUp"]) == (1, False)
    second = answer(seeded_client, headers, "example-challenge-2", "A")
    assert second["stats"]["xp"] == 40
    assert (second["stats"]["level"], second["levelUp"]) == (3, True)


def test_guests_get_feedback_but_no_xp(seeded_client):
    result = answer(seeded_client, None, "example-challenge-1", "B")
    assert result["isCorrect"] is True
    assert result["xpEarned"] == 0
    assert result["stats"] is None
