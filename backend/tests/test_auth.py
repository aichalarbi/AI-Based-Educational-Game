from datetime import datetime, timedelta, timezone

from backend.app.models import Attempt, LoginSession, Player
from backend.tests.conftest import register

CREDENTIALS = {"username": "Hatim", "password": "secret-pass-1"}


def test_register_returns_token_and_player(client):
    response = client.post("/api/auth/register", json=CREDENTIALS)
    assert response.status_code == 201
    body = response.json()
    assert body["token"]
    assert body["player"]["username"] == "Hatim"
    assert "password" not in str(body).lower()


def test_password_is_not_stored_in_plain_text(client, session_factory):
    client.post("/api/auth/register", json=CREDENTIALS)
    with session_factory() as db:
        player = db.query(Player).one()
        assert CREDENTIALS["password"] not in player.password_hash
        assert player.password_hash.startswith("pbkdf2_sha256$")


def test_username_is_unique_ignoring_case(client):
    client.post("/api/auth/register", json=CREDENTIALS)
    response = client.post("/api/auth/register", json={**CREDENTIALS, "username": "hATIM"})
    assert response.status_code == 409


def test_invalid_registration(client):
    assert client.post("/api/auth/register", json={**CREDENTIALS, "username": "ab"}).status_code == 422
    assert client.post("/api/auth/register", json={**CREDENTIALS, "username": "no spaces"}).status_code == 422
    assert client.post("/api/auth/register", json={**CREDENTIALS, "password": "short"}).status_code == 422


def test_login_and_me(client):
    client.post("/api/auth/register", json=CREDENTIALS)
    response = client.post("/api/auth/login", json={**CREDENTIALS, "username": "hatim"})
    assert response.status_code == 200
    token = response.json()["token"]
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["username"] == "Hatim"


def test_wrong_login_gives_same_error(client):
    client.post("/api/auth/register", json=CREDENTIALS)
    wrong_password = client.post("/api/auth/login", json={**CREDENTIALS, "password": "wrong-pass-1"})
    unknown_user = client.post("/api/auth/login", json={**CREDENTIALS, "username": "nobody"})
    assert wrong_password.status_code == unknown_user.status_code == 401
    assert wrong_password.json() == unknown_user.json()


def test_me_needs_login(client):
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer nonsense"}).status_code == 401


def test_logout_ends_session(client):
    headers, _ = register(client)
    assert client.post("/api/auth/logout", headers=headers).status_code == 204
    assert client.get("/api/auth/me", headers=headers).status_code == 401


def test_expired_session_is_rejected(client, session_factory):
    headers, _ = register(client)
    with session_factory() as db:
        session = db.query(LoginSession).one()
        session.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
        db.commit()
    assert client.get("/api/auth/me", headers=headers).status_code == 401


# --- Attempts and login ---------------------------------------------------------------

def answer(client, headers=None, **extra):
    return client.post(
        "/api/attempts",
        json={"challengeId": "example-challenge-1", "selectedOptionId": "B", **extra},
        headers=headers or {},
    )


def test_attempt_is_saved_for_logged_in_player(seeded_client, seeded_session_factory):
    headers, player = register(seeded_client)
    response = answer(seeded_client, headers)
    assert response.status_code == 201
    assert response.json()["playerId"] == player["id"]
    with seeded_session_factory() as db:
        assert db.get(Attempt, response.json()["id"]).player_id == player["id"]


def test_guest_attempts_still_work(seeded_client):
    assert answer(seeded_client).status_code == 201
    assert answer(seeded_client, playerId="guest-1").json()["playerId"] == "guest-1"


def test_cannot_answer_as_another_registered_player(seeded_client):
    headers, player = register(seeded_client)
    other_headers, _ = register(seeded_client, username="aicha")
    # Without login, using a registered player's id is not allowed.
    assert answer(seeded_client, playerId=player["id"]).status_code == 401
    # Logged in as someone else, also not allowed.
    assert answer(seeded_client, other_headers, playerId=player["id"]).status_code == 403
    # Your own id together with your login is fine.
    assert answer(seeded_client, headers, playerId=player["id"]).status_code == 201


def test_invalid_token_on_attempt_is_rejected(seeded_client):
    assert answer(seeded_client, {"Authorization": "Bearer nonsense"}).status_code == 401


def test_attempt_list_shows_only_own_attempts_when_logged_in(seeded_client):
    headers, player = register(seeded_client)
    other_headers, _ = register(seeded_client, username="aicha")
    answer(seeded_client, headers)
    answer(seeded_client, other_headers)
    answer(seeded_client, playerId="guest-1")

    mine = seeded_client.get("/api/missions/example-mission-1/attempts", headers=headers).json()
    assert [a["playerId"] for a in mine] == [player["id"]]

    # Guests only see guest attempts.
    guest_view = seeded_client.get("/api/missions/example-mission-1/attempts").json()
    assert [a["playerId"] for a in guest_view] == ["guest-1"]
    assert seeded_client.get(
        "/api/missions/example-mission-1/attempts", params={"playerId": player["id"]}
    ).status_code == 401
