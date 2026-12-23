import challengeFile from '../../../content/island3/island3_challenges.json'
import lessonFile from '../../../content/island3/island3_lessons.json'
import storyFile from '../../../content/island3/island3_story.json'
import type { IslandExperienceContent } from './islandExperience'

const island3Content: IslandExperienceContent = {
  scenes: storyFile.scenes,
  lessons: lessonFile.lessons,
  challenges: challengeFile.challenges,
}

export default island3Content
