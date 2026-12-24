from sqlalchemy import func, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.app import seed as seed_module
from backend.app.db import make_engine
from backend.app.models import Challenge, Mission, Player
from backend.app.seed import find_islands, seed


def make_db():
    engine = make_engine("sqlite://", poolclass=StaticPool)
    return engine, sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def count(factory, model):
    with factory() as db:
        return db.scalar(select(func.count()).select_from(model))


def test_finds_all_island_folders():
    islands = find_islands()
    assert islands[:4] == [1, 2, 3, 4]


def test_seed_loads_all_islands_and_can_be_repeated():
    engine, factory = make_db()
    results = seed(factory, engine)
    assert [number for number, _, _ in results] == find_islands()
    missions, challenges = count(factory, Mission), count(factory, Challenge)
    assert missions == len(results)
    assert challenges == sum(c for _, _, c in results) > 0

    # Running it again changes nothing (update by id, no duplicates).
    seed(factory, engine)
    assert (count(factory, Mission), count(factory, Challenge)) == (missions, challenges)


def test_seed_keeps_players_but_reset_deletes_them():
    engine, factory = make_db()
    seed(factory, engine)
    with factory() as db:
        db.add(Player(id="p1", username="hatim", username_key="hatim", password_hash="x"))
        db.commit()

    seed(factory, engine)
    assert count(factory, Player) == 1

    seed(factory, engine, reset=True)
    assert count(factory, Player) == 0
    assert count(factory, Challenge) > 0


def test_main_reports_error_without_islands(monkeypatch, tmp_path, capsys):
    monkeypatch.setattr(seed_module, "find_islands", lambda: [])
    engine, factory = make_db()
    monkeypatch.setattr(seed_module, "engine", engine)
    monkeypatch.setattr(seed_module, "SessionLocal", factory)
    assert seed_module.main([]) == 1
    assert "no island folders" in capsys.readouterr().err
