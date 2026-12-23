"""Import authored island challenges and rubrics into the API database."""

import argparse
import json
from pathlib import Path

from pydantic import ValidationError

from .db import SessionLocal, init_db
from .schemas import ContentFile
from .services.content_import import ContentError, import_content


def build_content(island_number: int) -> ContentFile:
    repo_root = Path(__file__).resolve().parents[2]
    island_dir = repo_root / "content" / f"island{island_number}"
    challenges_file = json.loads(
        (island_dir / f"island{island_number}_challenges.json").read_text(encoding="utf-8")
    )
    rubrics_file = json.loads(
        (island_dir / f"island{island_number}_rubrics.json").read_text(encoding="utf-8")
    )
    story_file = json.loads(
        (island_dir / f"island{island_number}_story.json").read_text(encoding="utf-8")
    )
    rubrics = {rubric["challengeId"]: rubric for rubric in rubrics_file["rubrics"]}
    challenges = []
    for challenge in challenges_file["challenges"]:
        rubric = rubrics[challenge["id"]]
        challenges.append(
            {
                "id": challenge["id"],
                "conceptId": challenge["conceptId"],
                "title": challenge["title"],
                "prompt": challenge["prompt"],
                "options": challenge["options"],
                "rubric": {
                    "correctOptionId": rubric["correctOptionId"],
                    "correctFeedbackCode": "CORRECT",
                    "incorrectFeedbackCode": "REVIEW_CONCEPT",
                },
                "feedbackMessages": {
                    "CORRECT": rubric["feedbackCorrect"],
                    "REVIEW_CONCEPT": rubric["feedbackIncorrect"],
                },
            }
        )

    mission_ids = {
        1: "foundations-island",
        2: "design-island",
        3: "portrait-island",
        4: "atlas-island",
    }
    return ContentFile.model_validate(
        {
            "missions": [
                {
                    "id": mission_ids[island_number],
                    "title": challenges_file["missionTitle"],
                    "description": story_file["premise"],
                    "challenges": challenges,
                }
            ]
        }
    )


def import_island(island_number: int) -> int:
    try:
        content = build_content(island_number)
        init_db()
        with SessionLocal() as db:
            mission_count, challenge_count = import_content(db, content)
    except (OSError, KeyError, ValueError, ValidationError, ContentError) as error:
        print(f"ERROR: {error}")
        return 1

    print(
        f"Imported {mission_count} mission(s), {challenge_count} challenge(s) "
        f"from content/island{island_number}/"
    )
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("island", type=int, choices=(1, 2, 3, 4))
    return import_island(parser.parse_args().island)


if __name__ == "__main__":
    raise SystemExit(main())
