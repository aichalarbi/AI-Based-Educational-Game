
"""Validate Island 1 educational content (P4).

Run from the repository root:
    python content/validate_content.py
"""

import json
from pathlib import Path

FOLDER = Path(__file__).resolve().parent / "island1"
ERRORS = []


def check(condition, message):
    if not condition:
        ERRORS.append(message)


def load(filename, alternative=None):
    path = FOLDER / filename

    if not path.exists() and alternative:
        path = FOLDER / alternative

    try:
        data = json.loads(path.read_text(encoding="utf-8-sig"))
        if not isinstance(data, dict):
            raise ValueError("top level must be a JSON object")
        return data

    except (OSError, UnicodeError, ValueError) as exc:
        ERRORS.append(f"Cannot read {path.name}: {exc}")
        return {}


def collect(document, field, id_field):
    entries = document.get(field)

    if not isinstance(entries, list):
        ERRORS.append(f"Missing or invalid '{field}' list")
        return {}

    result = {}

    for number, item in enumerate(entries, 1):
        if not isinstance(item, dict):
            ERRORS.append(f"{field} item {number} is not an object")
            continue

        key = item.get(id_field)

        check(
            isinstance(key, str) and bool(key.strip()),
            f"{field} item {number}: missing {id_field}"
        )

        if not isinstance(key, str) or not key.strip():
            continue

        check(key not in result, f"Duplicate {id_field}: {key}")
        result[key] = item

    return result


def required(obj, fields, label):
    for field in fields:
        value = obj.get(field)

        check(
            isinstance(value, str) and bool(value.strip()),
            f"{label}: missing or empty {field}"
        )


def source_check(obj, label):
    refs = obj.get("sourceReferences")

    check(
        isinstance(refs, list) and bool(refs),
        f"{label}: missing sourceReferences"
    )

    if isinstance(refs, list):
        for ref in refs:
            if not isinstance(ref, dict):
                ERRORS.append(f"{label}: invalid source reference")
            else:
                required(ref, ["file"], f"{label} source")

                page = ref.get("pdfPage")

                check(
                    type(page) is int and page > 0,
                    f"{label}: invalid pdfPage {page}"
                )


def main():
    lesson_doc = load(
        "island1_lessons.json",
        "island1_lessons.JSON"
    )
    challenge_doc = load("island1_challenges.json")
    rubric_doc = load("island1_rubrics.json")
    story_doc = load("island1_story.json")

    lessons = collect(lesson_doc, "lessons", "id")
    challenges = collect(challenge_doc, "challenges", "id")
    rubrics = collect(rubric_doc, "rubrics", "challengeId")
    scenes = collect(story_doc, "scenes", "id")

    objectives = set()
    covered = set()

    for lesson_id, lesson in lessons.items():
        required(lesson, ["title", "body"], lesson_id)
        source_check(lesson, lesson_id)

        lesson_objectives = lesson.get("learningObjectiveIds", [])

        if (
            isinstance(lesson_objectives, list)
            and all(isinstance(obj, str) for obj in lesson_objectives)
        ):
            objectives.update(lesson_objectives)
        else:
            ERRORS.append(
                f"{lesson_id}: invalid learningObjectiveIds"
            )

    for challenge_id, challenge in challenges.items():
        required(challenge, ["title", "prompt"], challenge_id)
        source_check(challenge, challenge_id)

        lesson_id = challenge.get("lessonId")
        scene_id = challenge.get("storySceneId")

        check(
            lesson_id in lessons,
            f"{challenge_id}: unknown lesson {lesson_id}"
        )
        check(
            scene_id in scenes,
            f"{challenge_id}: unknown scene {scene_id}"
        )

        if scene_id in scenes:
            check(
                scenes[scene_id].get("challengeId") == challenge_id,
                f"{challenge_id}: scene does not link back"
            )

        concept_id = challenge.get("conceptId")

        if isinstance(concept_id, str) and concept_id:
            covered.add(concept_id)

        options = challenge.get("options", [])

        check(
            isinstance(options, list) and len(options) >= 2,
            f"{challenge_id}: needs at least two options"
        )

        option_ids = []

        if isinstance(options, list):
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

                if isinstance(option.get("id"), str):
                    option_ids.append(option["id"])

        check(
            len(option_ids) == len(set(option_ids)),
            f"{challenge_id}: duplicate option IDs"
        )

        rubric = rubrics.get(challenge_id)

        check(
            rubric is not None,
            f"{challenge_id}: missing rubric"
        )

        if rubric:
            check(
                rubric.get("correctOptionId") in option_ids,
                f"{challenge_id}: correct answer is not an available option"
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

    for rubric_id in rubrics:
        check(
            rubric_id in challenges,
            f"{rubric_id}: rubric without challenge"
        )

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

        dialogue = scene.get("dialogue", [])

        check(
            isinstance(dialogue, list) and bool(dialogue),
            f"{scene_id}: missing dialogue"
        )

        if isinstance(dialogue, list):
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

    for objective in sorted(objectives - covered):
        ERRORS.append(
            f"Learning objective {objective} has no challenge"
        )

    print("\nP4 CONTENT VALIDATION — ISLAND 1")

    print(
        f"Lessons: {len(lessons)} | "
        f"Challenges: {len(challenges)} | "
        f"Rubrics: {len(rubrics)} | "
        f"Scenes: {len(scenes)}"
    )

    print(
        f"Learning objectives covered: "
        f"{len(objectives & covered)}/{len(objectives)}"
    )

    for issue in ERRORS:
        print("ERROR:", issue)

    if ERRORS:
        print(f"FAILED — {len(ERRORS)} error(s)")
        return 1

    print("PASSED — All structural checks passed.")
    print(
        "NOTE: Educational accuracy and lecture citations "
        "still require human review."
    )

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
