from backend.tests.conftest import register

URL = "/api/leaderboard"


def answer(client, headers, challenge, option):
    response = client.post(
        "/api/attempts",
        json={"challengeId": challenge, "selectedOptionId": option},
        headers=headers or {},
    )
    assert response.status_code == 201


def test_empty_leaderboard(seeded_client):
    assert seeded_client.get(URL).json() == {"entries": [], "me": None, "totalPlayers": 0}


def test_sorted_by_xp_with_shared_ranks(seeded_client):
    hatim, _ = register(seeded_client, "hatim")
    aicha, _ = register(seeded_client, "aicha")
    nourhen, _ = register(seeded_client, "nourhen")
    register(seeded_client, "oussama")  # 0 XP

    # aicha: completes the mission = 10 + 10 + 20 bonus = 40 XP
    answer(seeded_client, aicha, "example-challenge-1", "B")
    answer(seeded_client, aicha, "example-challenge-2", "A")
    # hatim and nourhen: 10 XP each
    answer(seeded_client, hatim, "example-challenge-1", "B")
    answer(seeded_client, nourhen, "example-challenge-2", "A")
    # guests never appear
    answer(seeded_client, None, "example-challenge-1", "B")

    body = seeded_client.get(URL).json()
    assert [(e["rank"], e["username"], e["xp"]) for e in body["entries"]] == [
        (1, "aicha", 40),
        (2, "hatim", 10),
        (2, "nourhen", 10),
        (4, "oussama", 0),
    ]
    assert body["entries"][0]["completedMissions"] == 1
    assert body["entries"][0]["level"] == 1
    assert body["totalPlayers"] == 4
    assert body["me"] is None
    # No secret data in the leaderboard.
    assert "id" not in body["entries"][0] and "password" not in str(body).lower()


def test_limit_and_my_own_rank(seeded_client):
    first, _ = register(seeded_client, "aicha")
    me, _ = register(seeded_client, "hatim")
    answer(seeded_client, first, "example-challenge-1", "B")

    body = seeded_client.get(URL, params={"limit": 1}, headers=me).json()
    assert [e["username"] for e in body["entries"]] == ["aicha"]
    # I am not in the top 1, but I still see my own rank.
    assert body["me"]["username"] == "hatim"
    assert body["me"]["rank"] == 2


def test_invalid_limit(seeded_client):
    assert seeded_client.get(URL, params={"limit": 0}).status_code == 422
    assert seeded_client.get(URL, params={"limit": 101}).status_code == 422
