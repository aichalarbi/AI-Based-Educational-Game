

## Overview
Knowledge Islands is an educational game where players explore floating islands, learn Serious Games concepts, and complete challenges.

The storyline follows **The Vanishing Bridges**: mysterious events have disconnected the islands, and players must recover lost knowledge to uncover what happened.

The first island, **The Lost Purpose**, introduces Serious Games through an investigation guided by *The Archivist*.


## Files

All files are located in `content/`.

| File | Purpose |
|---|---|
| `island1_lessons.json` | Educational explanations |
| `island1_story.json` | Story scenes and dialogue |
| `island1_challenges.json` | Questions and answer options |
| `island1_rubrics.json` | Correct answers and feedback |
| `validate_content.py` | Content validation script |

## Integration
The files are connected through unique IDs linking story scenes, lessons, questions, and answers.

**Frontend:** Displays the story, lessons, challenges, and feedback.

**Backend / Learning Engine:** Handles answer evaluation, feedback selection, and progress tracking.

The content is currently a draft and will be expanded and reviewed.


