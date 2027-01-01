import { useCallback, useEffect, useRef, useState } from 'react'
import './IslandMap.css'
import ArchivistCharacter from './ArchivistCharacter'
import TravelerCharacter from './TravelerCharacter'
import island1Content from '../content/island1'
import { apiFetch, getMissionChallenges, getPlayerProgress, type MissionChallenge, type PlayerStats } from '../api/missions'
import { getServerXpReward, getSessionXpAward } from '../xpRewards'

interface IslandMapProps {
  onBack: () => void
  onComplete: () => void
  onStatsChange: (stats: PlayerStats) => void
  stats: PlayerStats | null
}

interface AttemptResult {
  isCorrect: boolean
  feedbackMessage: string
  nextAction: 'continue' | 'review'
  xpEarned?: number
  levelUp?: boolean
  stats?: PlayerStats | null
  xpSource?: 'server' | 'session'
}

type Screen = 'intro' | 'story' | 'lesson' | 'challenge'

function IslandMap({ onBack, onComplete, onStatsChange, stats }: IslandMapProps) {
  const [sceneIndex, setSceneIndex] = useState(0)
  const [dialogueIndex, setDialogueIndex] = useState(0)
  const [screen, setScreen] = useState<Screen>('intro')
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
  const speakTimerRef = useRef<ReturnType<typeof window.setTimeout> | null>(null)
  const wordTimerRef = useRef<ReturnType<typeof window.setTimeout> | null>(null)
  const fallbackTimerRef = useRef<ReturnType<typeof window.setInterval> | null>(null)
  const scene = island1Content.scenes[sceneIndex]
  const dialogue = scene.dialogue[dialogueIndex]
  const archivistSpeaking = dialogue.speaker.toLowerCase().includes('archivist')
  const lesson = scene.lessonId
    ? island1Content.lessons.find((item) => item.id === scene.lessonId)
    : undefined
  const challenge = scene.challengeId
    ? challenges.find((item) => item.id === scene.challengeId)
    : undefined

  useEffect(() => {
    const controller = new AbortController()
    void getMissionChallenges('foundations-island', controller.signal)
      .then(setChallenges)
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setChallengeLoadError(error instanceof Error ? error.message : 'Could not load challenges.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setChallengesLoading(false)
      })
    return () => controller.abort()
  }, [])

  const clearMouthTimers = useCallback(() => {
    if (wordTimerRef.current !== null) window.clearTimeout(wordTimerRef.current)
    if (fallbackTimerRef.current !== null) window.clearInterval(fallbackTimerRef.current)
    wordTimerRef.current = null
    fallbackTimerRef.current = null
  }, [])

  const stopVoice = () => {
    utteranceRef.current = null
    window.speechSynthesis?.cancel()
    clearMouthTimers()
    setSpeaking(false)
    setMouthOpen(false)
  }

  const speak = (index: number) => {
    if (!('speechSynthesis' in window)) return
    if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current)
    utteranceRef.current = null
    window.speechSynthesis.cancel()
    window.speechSynthesis.resume()
    clearMouthTimers()
    setSpeaking(false)
    setMouthOpen(false)
    const text = scene.dialogue[index].text
    const speaker = scene.dialogue[index].speaker.toLowerCase()
    const isArchivist = speaker.includes('archivist')
    const utterance = new SpeechSynthesisUtterance(text)
    const englishVoices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith('en'))
    const archivistVoice = englishVoices.find((voice) => /daniel|google uk english male|ryan.*natural|male/i.test(voice.name))
      ?? englishVoices.find((voice) => voice.lang.toLowerCase().startsWith('en-gb'))
      ?? englishVoices[0]
      ?? null
    const travelerVoice = englishVoices.find((voice) => /samantha|ava|jenny|zira|female|google.*english.*female/i.test(voice.name))
      ?? englishVoices.find((voice) => voice !== archivistVoice)
      ?? englishVoices[0]
      ?? null
    utterance.voice = isArchivist ? archivistVoice : travelerVoice
    utterance.lang = utterance.voice?.lang ?? (isArchivist ? 'en-GB' : 'en-US')
    utterance.rate = isArchivist ? 0.82 : 0.98
    utterance.pitch = isArchivist ? 0.72 : 1.18
    utterance.onstart = () => {
      if (utteranceRef.current !== utterance) return
      setSpeaking(true)
      fallbackTimerRef.current = window.setInterval(() => setMouthOpen((open) => !open), 175)
    }
    utterance.onboundary = (event) => {
      if (utteranceRef.current !== utterance) return
      const word = text.slice(event.charIndex).match(/[\w'-]+/)?.[0]
      if (!word) return
      if (fallbackTimerRef.current !== null) window.clearInterval(fallbackTimerRef.current)
      fallbackTimerRef.current = null
      if (wordTimerRef.current !== null) window.clearTimeout(wordTimerRef.current)
      setMouthOpen(true)
      wordTimerRef.current = window.setTimeout(() => {
        setMouthOpen(false)
        wordTimerRef.current = null
      }, Math.min(380, Math.max(100, word.length * 52)))
    }
    const finishSpeech = () => {
      if (utteranceRef.current !== utterance) return
      clearMouthTimers()
      setSpeaking(false)
      setMouthOpen(false)
      utteranceRef.current = null
    }
    utterance.onend = finishSpeech
    utterance.onerror = finishSpeech
    utteranceRef.current = utterance
    speakTimerRef.current = window.setTimeout(() => {
      speakTimerRef.current = null
      if (utteranceRef.current === utterance) window.speechSynthesis.speak(utterance)
    }, 80)
  }

  useEffect(() => () => {
    clearMouthTimers()
    if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current)
    utteranceRef.current = null
    window.speechSynthesis?.cancel()
  }, [clearMouthTimers])

  const goToNextScene = () => {
    const nextScene = sceneIndex + 1
    if (nextScene === island1Content.scenes.length) {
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
        body: JSON.stringify({ challengeId: challenge.id, selectedOptionId: selectedOption }),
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
      setSubmitError(error instanceof TypeError
        ? 'The answer service is offline. Start the backend, then try again.'
        : error instanceof Error ? error.message : 'Your answer could not be checked.')
    } finally {
      setSubmitting(false)
    }
  }

  const retryAnswer = () => {
    setSelectedOption('')
    setAttempt(null)
    setSubmitError('')
  }

  const continueLabel = dialogueIndex < scene.dialogue.length - 1
    ? 'CONTINUE'
    : scene.lessonId ? 'OPEN LESSON' : scene.challengeId ? 'BEGIN CHALLENGE' : 'NEXT SCENE'

  return (
    <main className="adventure-page">
      <header className="top-bar">
        <button className="brand back-to-map" type="button" onClick={onBack} aria-label="Return to island map">
          <span className="brand-symbol">*</span><span>KNOWLEDGE ISLANDS</span>
        </button>
        <div className="player-info"><span>0 SHARDS</span><span>CHAPTER 01 / 04</span></div>
      </header>

      <section className="world has-island-art" aria-label="A storybook view of Foundations Island">
        {screen === 'story' && (archivistSpeaking
          ? <ArchivistCharacter mouthOpen={mouthOpen} />
          : <TravelerCharacter mouthOpen={mouthOpen} />)}
        {screen !== 'intro' && <div className="scene-caption"><span>{String(sceneIndex + 1).padStart(2, '0')}</span><div><b>{scene.title.toUpperCase()}</b><small>{scene.location}</small></div></div>}
        {screen !== 'intro' && <div className="scene-hint">A story begins <span>v</span></div>}
      </section>

      <section className={`story-panel${screen === 'intro' ? ' story-panel-intro' : screen === 'story' ? archivistSpeaking ? ' story-panel-speaker-archivist' : ' story-panel-speaker-traveler' : ' story-panel-expanded'}`} aria-live="polite">
        {screen === 'intro' ? <>
          <div className="dialogue-copy island-opening-copy">
            <span>FOUNDATIONS ISLAND · FIRST VOYAGE</span>
            <h1>The Lost Purpose</h1>
            <p>Somewhere, the reason games matter has gone missing.</p>
          </div>
          <button className="continue-button island-opening-start" type="button" onClick={() => setScreen('story')}>
            <span>BEGIN THE STORY</span><b aria-hidden="true">&gt;</b>
          </button>
        </> : <>
        <div className="dialogue-portrait" aria-hidden="true">{screen === 'story' ? (archivistSpeaking ? 'A' : 'T') : screen === 'lesson' ? 'L' : '?'}</div>
        <div className="dialogue-copy">
          {screen === 'story' ? <><span>{dialogue.speaker.toUpperCase()}</span><p>{dialogue.text}</p></> : screen === 'lesson' && lesson ? <>
            <span>{lesson.id} · FIELD NOTES</span><h2>{lesson.title}</h2><p>{lesson.body}</p>
            {lesson.originalExample && <div className="island1-example"><b>{lesson.originalExample.title}</b><p>{lesson.originalExample.description}</p><strong>{lesson.originalExample.pointToNotice}</strong></div>}
            {lesson.originalExamples?.map((example) => <div className="island1-example" key={example.label}><b>{example.label}</b><p>{example.description}</p></div>)}
            <ul>{lesson.keyTakeaways.map((takeaway) => <li key={takeaway}>{takeaway}</li>)}</ul>
          </> : screen === 'challenge' && challenge ? <>
            <span>{challenge.id} · RECORD CHALLENGE</span><h2>{challenge.title}</h2><p>{challenge.prompt}</p>
            <fieldset disabled={attempt !== null || submitting} className="island1-options"><legend>Choose one answer</legend>
              {challenge.options.map((option) => <label key={option.id} className={selectedOption === option.id ? 'is-selected' : ''}>
                <input type="radio" name={challenge.id} checked={selectedOption === option.id} onChange={() => setSelectedOption(option.id)} />{option.text}
              </label>)}
            </fieldset>
            {submitError && <p role="alert" className="island1-error">{submitError}</p>}
            {attempt && <p role="status" className={`island1-feedback${attempt.isCorrect ? ' is-correct' : ''}`}>{attempt.isCorrect && attempt.xpEarned !== undefined ? `Correct! You earned ${attempt.xpEarned} XP${attempt.xpSource === 'session' ? ' this session.' : '.'}` : attempt.feedbackMessage}</p>}
            {attempt?.isCorrect && attempt.xpSource === 'session' && <p className="xp-earned">Session XP: {sessionXp}</p>}
            {attempt?.isCorrect && attempt.xpSource === 'server' && stats && <p className="xp-earned">Total XP: {stats.xp} · Level {stats.level}</p>}
            {attempt?.levelUp && <p className="level-up-message" role="status">A new level has been reached: Level {attempt.stats?.level}!</p>}
          </> : screen === 'challenge' && challengesLoading ? <><span>LOADING CHALLENGE</span><p>Fetching this challenge from the library…</p></>
            : screen === 'challenge' && challengeLoadError ? <><span>CHALLENGES UNAVAILABLE</span><p>{challengeLoadError}</p></>
              : screen === 'lesson' ? <><span>LESSON NOT FOUND</span><p>This scene refers to a lesson that could not be found.</p></>
                : screen === 'challenge' ? <><span>CHALLENGE NOT FOUND</span><p>This scene refers to a challenge that is missing from the mission.</p></>
                  : <><span>CONTENT UNAVAILABLE</span><p>The content for this scene could not be found.</p></>}
        </div>
        {screen === 'story' && <button className="voice-button" type="button" onClick={() => speaking ? stopVoice() : speak(dialogueIndex)} aria-label={speaking ? 'Stop voice' : 'Play dialogue voice'}>{speaking ? 'STOP VOICE' : 'PLAY VOICE'}</button>}
        {screen === 'story' ? <button className="continue-button" type="button" onClick={continueStory}><span>{continueLabel}</span><b>&gt;</b></button> : screen === 'lesson' ? <button className="complete-island-button" type="button" onClick={goToNextScene}>RETURN TO STORY <span>&gt;</span></button> : !challenge ? null : attempt?.nextAction === 'continue' ? <button className="complete-island-button" type="button" onClick={goToNextScene}>CONTINUE STORY <span>&gt;</span></button> : attempt ? <button className="complete-island-button" type="button" onClick={retryAnswer}>TRY AGAIN</button> : <button className="complete-island-button" type="button" disabled={!selectedOption || submitting} onClick={() => void submitAnswer()}>{submitting ? 'CHECKING…' : 'CHECK ANSWER'}</button>}
        </>}
      </section>

      <footer className="adventure-footer"><span>*</span> RESTORE THE RECORDS. FIND THE WAY FORWARD.<span>*</span></footer>
    </main>
  )
}

export default IslandMap
