"""Set up the database and load the content of all islands - one command for the demo.

Usage (from the repository root):

    python -m backend.app.seed            create missing tables, load/update all islands
    python -m backend.app.seed --reset    DELETE ALL DATA (players, answers, content) first,
                                          then load all islands - a clean demo database

Loading is safe to repeat: islands are updated by id, players and answers are kept
(unless --reset is used).
"""

import argparse
import re
import sys
from pathlib import Path
from typing import List, Tuple

from pydantic import ValidationError

from .db import Base, SessionLocal, engine, init_db
from .import_island_content import build_content
from .services.content_import import ContentError, import_content

CONTENT_DIR = Path(__file__).resolve().parents[2] / "content"


def find_islands(content_dir: Path = CONTENT_DIR) -> List[int]:
    """Island numbers that have a content/islandN/ folder, in order."""
    numbers = []
    for folder in content_dir.glob("island*"):
        match = re.fullmatch(r"island(\d+)", folder.name)
        if folder.is_dir() and match:
            numbers.append(int(match.group(1)))
    return sorted(numbers)


def seed(session_factory=None, bind=None, reset: bool = False) -> List[Tuple[int, int, int]]:
    """Create the tables and import every island. Returns (island, missions, challenges).

    Without arguments it uses the configured database (KI_DATABASE_URL).
    """
    # Looked up at call time (not as default values), so tests can swap the database.
    session_factory = session_factory or SessionLocal
    bind = bind if bind is not None else engine
    if reset:
        from . import models  # noqa: F401  (registers all tables)

        Base.metadata.drop_all(bind=bind)
    init_db(bind=bind)

    results = []
    for number in find_islands():
        try:
            content = build_content(number)
        except KeyError as error:
            raise ContentError(
                f"island {number}: missing entry {error} "
                "(new island? add its mission id in import_island_content.py)"
            ) from error
        with session_factory() as db:
            missions, challenges = import_content(db, content)
        results.append((number, missions, challenges))
    return results


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Set up the database and load all islands.")
    parser.add_argument(
        "--reset",
        action="store_true",
        help="delete ALL data (players, answers, content) before loading",
    )
    args = parser.parse_args(argv)

    if args.reset:
        print("Resetting the database: all players and answers are deleted.")
    try:
        results = seed(reset=args.reset)
    except (OSError, ValueError, ValidationError, ContentError) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1

    if not results:
        print(f"ERROR: no island folders found in {CONTENT_DIR}", file=sys.stderr)
        return 1
    for number, _, challenges in results:
        print(f"Island {number}: {challenges} challenge(s) loaded")
    total = sum(challenges for _, _, challenges in results)
    print(f"Done: {len(results)} island(s), {total} challenge(s). Database: {engine.url}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
