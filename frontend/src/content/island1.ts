import challengeFile from '../../../content/island1/island1_challenges.json'
import lessonFile from '../../../content/island1/island1_lessons.json'
import storyFile from '../../../content/island1/island1_story.json'
import type { IslandExperienceContent } from './islandExperience'

const island1Content: IslandExperienceContent = {
  scenes: storyFile.scenes,
  lessons: lessonFile.lessons,
  challenges: challengeFile.challenges,
}

export default island1Content
