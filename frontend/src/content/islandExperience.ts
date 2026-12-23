export interface IslandExperienceContent {
  scenes: Array<{
    id: string
    title: string
    location: string
    dialogue: Array<{ speaker: string; text: string }>
    lessonId?: string
    challengeId?: string
  }>
  lessons: Array<{
    id: string
    title: string
    body: string
    originalExample?: { title: string; description: string; pointToNotice: string }
    originalExamples?: Array<{ label: string; description: string }>
    keyTakeaways: string[]
  }>
  challenges: Array<{
    id: string
    title: string
    prompt: string
    options: Array<{ id: string; text: string }>
  }>
}
