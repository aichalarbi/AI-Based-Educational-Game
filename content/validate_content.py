 

"""Validate P4 educational content for Islands 1-4.

Run from the repository root:
    py content/validate_content.py

Checks JSON structure and references, not educational correctness.
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ERRORS = []
GLOBAL_IDS = {"lessons": set(), "challenges": set(), "scenes": set()}


def check(condition, message):
    if not condition:
        ERRORS.append(message)


def required(obj, fields, label):
    for field in fields:
        check(
            isinstance(obj.get(field), str) and bool(obj[field].strip()),
            f"{label}: missing or empty {field}"
        )


def load(folder, filename):
    path = folder / filename

    try:
        data = json.loads(path.read_text(encoding="utf-8-sig"))

        if not isinstance(data, dict):
            raise ValueError("top level must be an object")

        return data

    except (OSError, UnicodeError, ValueError) as exc:
        ERRORS.append(
            f"{path.relative_to(ROOT)}: cannot read JSON: {exc}"
        )
        return {}


def collect(doc, field, id_field, island):
    entries = doc.get(field)

    if not isinstance(entries, list) or not entries:
        ERRORS.append(
            f"Island {island}: missing or empty '{field}' list"
        )
        return {}

    result = {}

    for number, item in enumerate(entries, 1):
        if not isinstance(item, dict):
            ERRORS.append(
                f"Island {island} {field}[{number}]: invalid object"
            )
            continue

        key = item.get(id_field)

        if not isinstance(key, str) or not key.strip():
            ERRORS.append(
                f"Island {island} {field}[{number}]: missing {id_field}"
            )
            continue

        check(
            key not in result,
            f"Island {island}: duplicate {id_field} {key}"
        )

        result[key] = item

        if field in GLOBAL_IDS:
            check(
                key not in GLOBAL_IDS[field],
                f"Duplicate {field} ID across islands: {key}"
            )
            GLOBAL_IDS[field].add(key)

    return result


def check_sources(obj, label):
    refs = obj.get("sourceReferences")

    if not isinstance(refs, list) or not refs:
        ERRORS.append(f"{label}: missing sourceReferences")
        return

    for number, ref in enumerate(refs, 1):
        if not isinstance(ref, dict):
            ERRORS.append(
                f"{label}: invalid source reference {number}"
            )
            continue

        required(
            ref,
            ["file", "topic"],
            f"{label} source {number}"
        )

        page = ref.get("pdfPage")

        check(
            type(page) is int and page > 0,
            f"{label}: invalid PDF page {page}"
        )


def check_island(number):
    folder = ROOT / f"island{number}"
    prefix = f"island{number}_"

    lesson_name = prefix + (
        "lessons.JSON" if number == 1 else "lessons.json"
    )

    docs = {
        "lessons": load(folder, lesson_name),
        "challenges": load(folder, prefix + "challenges.json"),
        "rubrics": load(folder, prefix + "rubrics.json"),
        "scenes": load(folder, prefix + "story.json"),
    }

    for kind, doc in docs.items():
        check(
            doc.get("islandId") == f"island-{number}",
            f"Island {number} {kind}: incorrect islandId"
        )

    lessons = collect(
        docs["lessons"], "lessons", "id", number
    )

    challenges = collect(
        docs["challenges"], "challenges", "id", number
    )

    rubrics = collect(
        docs["rubrics"], "rubrics", "challengeId", number
    )

    scenes = collect(
        docs["scenes"], "scenes", "id", number
    )

    objectives = set()
    covered = set()

    # Validate lessons and learning objectives
    for lesson_id, lesson in lessons.items():
        required(lesson, ["title", "body"], lesson_id)
        check_sources(lesson, lesson_id)

        goals = lesson.get("learningObjectiveIds")

        if not isinstance(goals, list) or not goals or not all(
            isinstance(g, str) and g.strip() for g in goals
        ):
            ERRORS.append(
                f"{lesson_id}: invalid learningObjectiveIds"
            )
            continue

        objectives.update(goals)

        prepared = lesson.get("preparesForChallenges")

        if not isinstance(prepared, list) or not prepared:
            ERRORS.append(
                f"{lesson_id}: missing preparesForChallenges"
            )
            continue

        if not all(isinstance(p, str) for p in prepared):
            ERRORS.append(
                f"{lesson_id}: invalid prepared challenge IDs"
            )
            continue

        check(
            len(prepared) == len(set(prepared)),
            f"{lesson_id}: duplicate prepared challenge ID"
        )

        for challenge_id in prepared:
            check(
                challenge_id in challenges,
                f"{lesson_id}: unknown prepared challenge {challenge_id}"
            )

            if challenge_id in challenges:
                check(
                    challenges[challenge_id].get("lessonId")
                    == lesson_id,
                    f"{lesson_id}: challenge {challenge_id} "
                    "points to a different lesson"
                )

    # Validate challenges and correct answers
    for challenge_id, challenge in challenges.items():
        required(
            challenge,
            ["title", "prompt", "conceptId"],
            challenge_id
        )

        check_sources(challenge, challenge_id)

        lesson_id = challenge.get("lessonId")
        scene_id = challenge.get("storySceneId")

        check(
            lesson_id in lessons,
            f"{challenge_id}: unknown lesson {lesson_id}"
        )

        check(
            scene_id in scenes,
            f"{challenge_id}: unknown story scene {scene_id}"
        )

        if scene_id in scenes:
            check(
                scenes[scene_id].get("challengeId")
                == challenge_id,
                f"{challenge_id}: story scene does not link back"
            )

        goal = challenge.get("conceptId")

        if isinstance(goal, str) and goal.strip():
            covered.add(goal)

            check(
                goal in objectives,
                f"{challenge_id}: unknown learning objective {goal}"
            )

        if lesson_id in lessons:
            lesson = lessons[lesson_id]

            check(
                challenge_id in lesson.get(
                    "preparesForChallenges", []
                ),
                f"{challenge_id}: not listed in lesson {lesson_id}"
            )

            check(
                goal in lesson.get("learningObjectiveIds", []),
                f"{challenge_id}: objective differs from "
                f"lesson {lesson_id}"
            )

        options = challenge.get("options")

        if not isinstance(options, list) or len(options) < 2:
            ERRORS.append(
                f"{challenge_id}: at least two options required"
            )
            options = []

        option_ids = []

        for option in options:
            if not isinstance(option, dict):
                ERRORS.append(
                    f"{challenge_id}: invalid option"
                )
                continue

            required(
                option,
                ["id", "text"],
                f"{challenge_id} option"
            )

            option_id = option.get("id")

            if isinstance(option_id, str):
                option_ids.append(option_id)

        check(
            len(option_ids) == len(set(option_ids)),
            f"{challenge_id}: duplicate option IDs"
        )

        rubric = rubrics.get(challenge_id)

        if rubric is None:
            ERRORS.append(
                f"{challenge_id}: missing rubric"
            )

        else:
            check(
                rubric.get("correctOptionId") in option_ids,
                f"{challenge_id}: correctOptionId is not "
                "a valid option"
            )

            required(
                rubric,
                [
                    "feedbackCorrect",
                    "feedbackIncorrect",
                    "misconceptionCode"
                ],
                f"{challenge_id} rubric"
            )

    # Detect rubrics without corresponding challenges
    for rubric_id in rubrics:
        check(
            rubric_id in challenges,
            f"{rubric_id}: rubric without a challenge"
        )

    # Validate story scenes and dialogue
    for scene_id, scene in scenes.items():
        required(scene, ["title"], scene_id)

        for field, targets in (
            ("lessonId", lessons),
            ("challengeId", challenges)
        ):
            if field in scene:
                check(
                    scene[field] in targets,
                    f"{scene_id}: unknown {field} {scene[field]}"
                )

        dialogue = scene.get("dialogue")

        if not isinstance(dialogue, list) or not dialogue:
            ERRORS.append(
                f"{scene_id}: missing dialogue"
            )
            continue

        for line in dialogue:
            if isinstance(line, dict):
                required(
                    line,
                    ["speaker", "text"],
                    f"{scene_id} dialogue"
                )
            else:
                ERRORS.append(
                    f"{scene_id}: invalid dialogue entry"
                )

    # Ensure all learning objectives have challenges
    for goal in sorted(objectives - covered):
        ERRORS.append(
            f"Island {number}: objective {goal} has no challenge"
        )

    # Island summary
    print(
        f"Island {number}: "
        f"{len(lessons)} lessons | "
        f"{len(challenges)} challenges | "
        f"{len(rubrics)} rubrics | "
        f"{len(scenes)} scenes | "
        f"objectives {len(objectives & covered)}/{len(objectives)}"
    )


def main():
    print("\nP4 CONTENT VALIDATION — ISLANDS 1-4")

    for number in (1, 2, 3, 4):
        check_island(number)

    for error in ERRORS:
        print("ERROR:", error)

    if ERRORS:
        print(f"FAILED — {len(ERRORS)} error(s)")
        return 1

    print("PASSED — All structural checks passed.")

    print(
        "NOTE: Educational accuracy and citations "
        "still require human review."
    )

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
