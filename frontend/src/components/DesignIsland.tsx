import { useState } from 'react'
import './DesignIsland.css'
import {
  designIslandChallenges,
  designIslandLessons,
  designIslandScenes,
} from '../content/designIsland'
import type { IslandExperienceContent } from '../content/islandExperience'

const apiBase = 'http://localhost:8000/api'

interface AttemptResult {
  isCorrect: boolean
  feedbackMessage: string
  nextAction: 'continue' | 'review'
}

interface DesignIslandProps {
  onBack: () => void
  onComplete: () => void
  islandNumber?: number
  islandTitle?: string
  heading?: string
  description?: string
  content?: IslandExperienceContent
}

type Screen = 'story' | 'lesson' | 'challenge'

function DesignIsland({
  onBack,
  onComplete,
  islandNumber = 2,
  islandTitle = "THE ARCHITECT'S SECRET",
  heading = 'The Broken Blueprint',
  description = "Learn how a game's parts work together, then restore the workshop's message.",
  content = { scenes: designIslandScenes, lessons: designIslandLessons, challenges: designIslandChallenges },
}: DesignIslandProps) {
  const [screen, setScreen] = useState<Screen>('story')
  const [sceneIndex, setSceneIndex] = useState(0)
  const [dialogueIndex, setDialogueIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState('')
  const [attempt, setAttempt] = useState<AttemptResult | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const scene = content.scenes[sceneIndex]
  const lesson = scene.lessonId
    ? content.lessons.find((item) => item.id === scene.lessonId)
    : undefined
  const challenge = scene.challengeId
    ? content.challenges.find((item) => item.id === scene.challengeId)
    : undefined
  const dialogue = scene.dialogue[dialogueIndex]

  const goToNextScene = () => {
    const nextScene = sceneIndex + 1
    if (nextScene === content.scenes.length) {
      onComplete()
      return
    }
    setSceneIndex(nextScene)
    setDialogueIndex(0)
    setScreen('story')
    setSelectedOption('')
    setAttempt(null)
    setSubmitError('')
  }

  const continueStory = () => {
    if (dialogueIndex < scene.dialogue.length - 1) {
      setDialogueIndex(dialogueIndex + 1)
    } else if (scene.lessonId) {
      setScreen('lesson')
    } else if (scene.challengeId) {
      setScreen('challenge')
    } else {
      goToNextScene()
    }
  }

  const submitAnswer = async () => {
    if (!challenge || !selectedOption || submitting) return

    setSubmitting(true)
    setSubmitError('')
    try {
      const response = await fetch(`${apiBase}/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challengeId: challenge.id,
          selectedOptionId: selectedOption,
        }),
      })
      const result = await response.json()
      if (!response.ok) {
        throw new Error(typeof result.detail === 'string' ? result.detail : 'Your answer could not be checked.')
      }
      setAttempt(result as AttemptResult)
    } catch (error) {
      setSubmitError(
        error instanceof TypeError
          ? 'The answer service is offline. Start the backend, then try again.'
          : error instanceof Error ? error.message : 'Your answer could not be checked.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const retryAnswer = () => {
    setSelectedOption('')
    setAttempt(null)
    setSubmitError('')
  }

  return (
    <main className="design-island-page">
      <header className="top-bar">
        <button className="brand back-to-map" type="button" onClick={onBack} aria-label="Return to islands">
          <span className="brand-symbol">*</span><span>KNOWLEDGE ISLANDS</span>
        </button>
        <div className="player-info"><span>ISLAND {String(islandNumber).padStart(2, '0')} / 04</span><span>{islandTitle}</span></div>
      </header>

      <section className="design-heading">
        <span className="eyebrow">THE ATLAS OF PLAY | ISLAND {String(islandNumber).padStart(2, '0')}</span>
        <h1>{heading}</h1>
        <p>{description}</p>
      </section>

      {screen === 'story' ? (
        <section className="design-panel story-panel-design" aria-live="polite">
          <div className="scene-meta">
            <span>SCENE {String(sceneIndex + 1).padStart(2, '0')} / {String(content.scenes.length).padStart(2, '0')}</span>
            <h2>{scene.title}</h2>
            <p>{scene.location}</p>
          </div>
          <div className="design-dialogue">
            <span className="dialogue-speaker">{dialogue.speaker.toUpperCase()}</span>
            <p>{dialogue.text}</p>
          </div>
          <button className="design-primary" type="button" onClick={continueStory}>
            {dialogueIndex < scene.dialogue.length - 1
              ? 'CONTINUE STORY'
              : scene.lessonId ? 'OPEN LESSON' : scene.challengeId ? 'BEGIN CHALLENGE' : sceneIndex === content.scenes.length - 1 ? 'FINISH ISLAND' : 'NEXT SCENE'}
            <span aria-hidden="true">&gt;</span>
          </button>
        </section>
      ) : screen === 'lesson' && lesson ? (
        <section className="design-panel lesson-panel" aria-live="polite">
          <span className="eyebrow">FIELD NOTES · {lesson.id}</span>
          <h2>{lesson.title}</h2>
          <p className="lesson-body">{lesson.body}</p>
          {lesson.originalExample && <aside className="lesson-example">
            <h3>{lesson.originalExample.title}</h3>
            <p>{lesson.originalExample.description}</p>
            <strong>{lesson.originalExample.pointToNotice}</strong>
          </aside>}
          {lesson.originalExamples?.map((example) => <aside className="lesson-example" key={example.label}>
            <h3>{example.label}</h3><p>{example.description}</p>
          </aside>)}
          <ul className="lesson-takeaways">
            {lesson.keyTakeaways.map((takeaway) => <li key={takeaway}>{takeaway}</li>)}
          </ul>
          <button className="design-primary" type="button" onClick={goToNextScene}>RETURN TO THE WORKSHOP <span aria-hidden="true">&gt;</span></button>
        </section>
      ) : screen === 'challenge' && challenge ? (
        <section className="design-panel challenge-panel" aria-live="polite">
          <span className="eyebrow">WORKSHOP CHALLENGE · {challenge.id}</span>
          <h2>{challenge.title}</h2>
          <p className="challenge-prompt">{challenge.prompt}</p>
          <fieldset disabled={attempt !== null || submitting}>
            <legend>Choose one answer</legend>
            {challenge.options.map((option) => (
              <label className={`answer-option${selectedOption === option.id ? ' is-selected' : ''}`} key={option.id}>
                <input
                  type="radio"
                  name={challenge.id}
                  value={option.id}
                  checked={selectedOption === option.id}
                  onChange={() => setSelectedOption(option.id)}
                />
                <span className="option-letter">{option.id.toUpperCase()}</span>
                <span>{option.text}</span>
              </label>
            ))}
          </fieldset>
          {submitError && <p className="challenge-error" role="alert">{submitError}</p>}
          {attempt && (
            <p className={`answer-feedback${attempt.isCorrect ? ' is-correct' : ' is-incorrect'}`} role="status">
              {attempt.feedbackMessage}
            </p>
          )}
          {attempt?.nextAction === 'continue' ? (
            <button className="design-primary" type="button" onClick={goToNextScene}>CONTINUE THE STORY <span aria-hidden="true">&gt;</span></button>
          ) : attempt ? (
            <button className="design-primary" type="button" onClick={retryAnswer}>TRY AGAIN</button>
          ) : (
            <button className="design-primary" type="button" disabled={!selectedOption || submitting} onClick={() => void submitAnswer()}>
              {submitting ? 'CHECKING…' : 'CHECK ANSWER'}
            </button>
          )}
        </section>
      ) : (
        <section className="design-panel design-error" role="alert">
          <h2>Island content is incomplete</h2>
          <p>The current scene refers to content that could not be found.</p>
          <button className="design-primary" type="button" onClick={goToNextScene}>CONTINUE <span aria-hidden="true">&gt;</span></button>
        </section>
      )}

      <footer className="design-footer"><span>*</span> {islandTitle} <span>*</span></footer>
    </main>
  )
}

export default DesignIsland
