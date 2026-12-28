import { useEffect, useRef, useState } from 'react'
import './DesignIsland.css'
import ArchivistCharacter from './ArchivistCharacter'
import TravelerCharacter from './TravelerCharacter'
import { designIslandLessons, designIslandScenes } from '../content/designIsland'
import type { IslandExperienceContent } from '../content/islandExperience'
import { apiFetch, getMissionChallenges, getPlayerProgress, type MissionChallenge, type PlayerStats } from '../api/missions'
import { getServerXpReward, getSessionXpAward } from '../xpRewards'

interface AttemptResult {
  isCorrect: boolean
  feedbackMessage: string
  nextAction: 'continue' | 'review'
  xpEarned?: number
  levelUp?: boolean
  stats?: PlayerStats | null
  xpSource?: 'server' | 'session'
}

interface DesignIslandProps {
  onBack: () => void
  onComplete: () => void
  onStatsChange: (stats: PlayerStats) => void
  stats: PlayerStats | null
  islandNumber?: number
  islandTitle?: string
  heading?: string
  description?: string
  content?: IslandExperienceContent
}

type Screen = 'intro' | 'story' | 'lesson' | 'challenge'

const islandMissionIds: Record<number, string> = {
  2: 'design-island',
  3: 'portrait-island',
  4: 'atlas-island',
}

function DesignIsland({
  onBack,
  onComplete,
  onStatsChange,
  stats,
  islandNumber = 2,
  islandTitle = "THE ARCHITECT'S SECRET",
  heading = 'The Broken Blueprint',
  description = "Learn how a game's parts work together, then restore the workshop's message.",
  content = { scenes: designIslandScenes, lessons: designIslandLessons },
}: DesignIslandProps) {
  const hasIslandArt = islandNumber === 2 || islandNumber === 3 || islandNumber === 4
  const [screen, setScreen] = useState<Screen>(hasIslandArt ? 'intro' : 'story')
  const [showSceneCard, setShowSceneCard] = useState(hasIslandArt)
  const [sceneIndex, setSceneIndex] = useState(0)
  const [dialogueIndex, setDialogueIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState('')
  const [attempt, setAttempt] = useState<AttemptResult | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [challenges, setChallenges] = useState<MissionChallenge[]>([])
  const [challengeLoadError, setChallengeLoadError] = useState('')
  const [challengesLoading, setChallengesLoading] = useState(true)
  const [sessionXp, setSessionXp] = useState(() => Number(localStorage.getItem('knowledge-islands-session-xp') ?? 0))
  const [speaking, setSpeaking] = useState(false)
  const [mouthOpen, setMouthOpen] = useState(false)
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const mouthTimerRef = useRef<ReturnType<typeof window.setInterval> | null>(null)
  const missionId = islandMissionIds[islandNumber]

  useEffect(() => {
    if (!missionId) {
      void Promise.resolve().then(() => {
        setChallengeLoadError(`No backend mission is configured for island ${islandNumber}.`)
        setChallengesLoading(false)
      })
      return
    }

    const controller = new AbortController()
    void getMissionChallenges(missionId, controller.signal)
      .then(setChallenges)
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setChallengeLoadError(error instanceof Error ? error.message : 'Could not load challenges.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setChallengesLoading(false)
      })
    return () => controller.abort()
  }, [islandNumber, missionId])

  const scene = content.scenes[sceneIndex]
  const lesson = scene.lessonId
    ? content.lessons.find((item) => item.id === scene.lessonId)
    : undefined
  const challenge = scene.challengeId
    ? challenges.find((item) => item.id === scene.challengeId)
    : undefined
  const dialogue = scene.dialogue[dialogueIndex]
  const archivistSpeaking = dialogue.speaker.toLowerCase().includes('archivist')

  const stopVoice = () => {
    utteranceRef.current = null
    window.speechSynthesis?.cancel()
    if (mouthTimerRef.current !== null) window.clearInterval(mouthTimerRef.current)
    mouthTimerRef.current = null
    setSpeaking(false)
    setMouthOpen(false)
  }

  const speakDialogue = () => {
    if (!('speechSynthesis' in window)) return
    stopVoice()
    const isArchivist = archivistSpeaking
    const voices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith('en'))
    const archivistVoice = voices.find((voice) => /daniel|google uk english male|ryan.*natural|male/i.test(voice.name))
      ?? voices.find((voice) => voice.lang.toLowerCase().startsWith('en-gb')) ?? voices[0]
    const travelerVoice = voices.find((voice) => /samantha|ava|jenny|zira|female|google.*english.*female/i.test(voice.name))
      ?? voices.find((voice) => voice !== archivistVoice) ?? voices[0]
    const utterance = new SpeechSynthesisUtterance(dialogue.text)
    utterance.voice = isArchivist ? archivistVoice ?? null : travelerVoice ?? null
    utterance.lang = utterance.voice?.lang ?? (isArchivist ? 'en-GB' : 'en-US')
    utterance.rate = isArchivist ? 0.82 : 0.98
    utterance.pitch = isArchivist ? 0.72 : 1.18
    utterance.onstart = () => {
      if (utteranceRef.current !== utterance) return
      setSpeaking(true)
      mouthTimerRef.current = window.setInterval(() => setMouthOpen((open) => !open), 175)
    }
    const finish = () => {
      if (utteranceRef.current !== utterance) return
      if (mouthTimerRef.current !== null) window.clearInterval(mouthTimerRef.current)
      mouthTimerRef.current = null
      utteranceRef.current = null
      setSpeaking(false)
      setMouthOpen(false)
    }
    utterance.onend = finish
    utterance.onerror = finish
    utteranceRef.current = utterance
    window.speechSynthesis.speak(utterance)
  }

  useEffect(() => () => {
    window.speechSynthesis?.cancel()
    if (mouthTimerRef.current !== null) window.clearInterval(mouthTimerRef.current)
  }, [])

  const goToNextScene = () => {
    const nextScene = sceneIndex + 1
    if (nextScene === content.scenes.length) {
      onComplete()
      return
    }
    setSceneIndex(nextScene)
    setDialogueIndex(0)
    setShowSceneCard(hasIslandArt)
    setScreen('story')
    setSelectedOption('')
    setAttempt(null)
    setSubmitError('')
  }

  const continueStory = () => {
    stopVoice()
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
      const response = await apiFetch('/attempts', {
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
      let attemptResult = result as AttemptResult
      if (attemptResult.xpEarned !== undefined) attemptResult = { ...attemptResult, xpSource: 'server' }
      if (attemptResult.stats) {
        onStatsChange(attemptResult.stats)
        if (attemptResult.isCorrect && attemptResult.xpEarned === undefined && stats) {
          const earned = getServerXpReward(undefined, stats.xp, attemptResult.stats.xp)
          if (earned !== undefined) attemptResult = { ...attemptResult, xpEarned: earned, xpSource: 'server' }
        }
      } else if (attemptResult.isCorrect && localStorage.getItem('knowledge-islands-token')) {
        try {
          const progress = await getPlayerProgress()
          const earned = getServerXpReward(undefined, stats?.xp, progress.stats.xp)
          onStatsChange(progress.stats)
          if (attemptResult.xpEarned === undefined && earned !== undefined) {
            attemptResult = { ...attemptResult, xpEarned: earned, xpSource: 'server' }
          }
        } catch {
          // Keep the correct-answer feedback if progress cannot be refreshed.
        }
      }
      if (attemptResult.isCorrect && attemptResult.xpEarned === undefined) {
        const reward = getSessionXpAward(Number(localStorage.getItem('knowledge-islands-session-xp') ?? 0))
        localStorage.setItem('knowledge-islands-session-xp', String(reward.total))
        setSessionXp(reward.total)
        attemptResult = { ...attemptResult, xpEarned: reward.earned, xpSource: 'session' }
      }
      setAttempt(attemptResult)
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

      {hasIslandArt && <div className={`design-island-world${islandNumber === 3 ? ' design-island-world-portraits' : ''}${islandNumber === 4 ? ' design-island-world-final' : ''}`} aria-label={islandNumber === 3 ? 'Hall of Forgotten Portraits' : islandNumber === 4 ? "Heaven's Island sanctuary" : 'Design Island workshop'}>
        {screen === 'story' && !showSceneCard && (archivistSpeaking
          ? <ArchivistCharacter mouthOpen={mouthOpen} />
          : <TravelerCharacter mouthOpen={mouthOpen} />)}
      </div>}

      {!hasIslandArt && <section className="design-heading">
        <span className="eyebrow">THE ATLAS OF PLAY | ISLAND {String(islandNumber).padStart(2, '0')}</span>
        <h1>{heading}</h1>
        <p>{description}</p>
      </section>}

      {screen === 'intro' && hasIslandArt ? (
        <section className="design-panel design-opening" aria-live="polite">
          <span className="eyebrow">{islandTitle} · THE JOURNEY CONTINUES</span>
          <h1>{heading}</h1>
          <p>{description}</p>
          <button className="design-primary" type="button" onClick={() => setScreen('story')}>BEGIN THE STORY <span aria-hidden="true">&gt;</span></button>
        </section>
      ) : screen === 'story' ? (
        hasIslandArt && showSceneCard ? (
          <section className="design-panel scene-card" aria-live="polite">
            <span className="eyebrow">SCENE {String(sceneIndex + 1).padStart(2, '0')} / {String(content.scenes.length).padStart(2, '0')}</span>
            <h2>{scene.title}</h2>
            <p>{scene.location}</p>
            <button className="design-primary" type="button" onClick={() => setShowSceneCard(false)}>ENTER SCENE <span aria-hidden="true">&gt;</span></button>
          </section>
        ) : (
        <section className={`design-panel story-panel-design${archivistSpeaking ? ' design-speaker-archivist' : ' design-speaker-traveler'}`} aria-live="polite">
          <div className="design-dialogue">
            <span className="dialogue-speaker">{dialogue.speaker.toUpperCase()}</span>
            <p>{dialogue.text}</p>
          </div>
          {hasIslandArt && <button className="design-voice" type="button" onClick={() => speaking ? stopVoice() : speakDialogue()}>{speaking ? 'STOP VOICE' : 'PLAY VOICE'}</button>}
          <button className="design-primary" type="button" onClick={continueStory}>
            {dialogueIndex < scene.dialogue.length - 1
              ? 'CONTINUE STORY'
              : scene.lessonId ? 'OPEN LESSON' : scene.challengeId ? 'BEGIN CHALLENGE' : sceneIndex === content.scenes.length - 1 ? 'FINISH ISLAND' : 'NEXT SCENE'}
            <span aria-hidden="true">&gt;</span>
          </button>
        </section>
        )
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
              {attempt.isCorrect && attempt.xpEarned !== undefined ? `Correct! You earned ${attempt.xpEarned} XP${attempt.xpSource === 'session' ? ' this session.' : '.'}` : attempt.feedbackMessage}
            </p>
          )}
          {attempt?.isCorrect && attempt.xpSource === 'session' && <p className="xp-earned">Session XP: {sessionXp}</p>}
          {attempt?.isCorrect && attempt.xpSource === 'server' && stats && <p className="xp-earned">Total XP: {stats.xp} · Level {stats.level}</p>}
          {attempt?.levelUp && <p className="level-up-message" role="status">A new level has been reached: Level {attempt.stats?.level}!</p>}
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
      ) : screen === 'challenge' && challengesLoading ? (
        <section className="design-panel" role="status"><h2>Loading challenge</h2><p>Fetching this challenge from the library…</p></section>
      ) : screen === 'challenge' && challengeLoadError ? (
        <section className="design-panel design-error" role="alert"><h2>Challenges unavailable</h2><p>{challengeLoadError}</p></section>
      ) : screen === 'challenge' ? (
        <section className="design-panel design-error" role="alert"><h2>Challenge not found</h2><p>This scene refers to a challenge that is missing from the mission.</p></section>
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
