import challengeFile from '../../../content/island4/island4_challenges.json'
import lessonFile from '../../../content/island4/island4_lessons.json'
import storyFile from '../../../content/island4/island4_story.json'
import type { IslandExperienceContent } from './islandExperience'

const island4Content: IslandExperienceContent = {
  scenes: storyFile.scenes,
  lessons: lessonFile.lessons,
  challenges: challengeFile.challenges,
}

export default island4Content
