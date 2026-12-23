import { useCallback, useEffect, useRef, useState } from 'react'
import './IslandMap.css'
import ArchivistCharacter from './ArchivistCharacter'
import island1Content from '../content/island1'

interface IslandMapProps {
  onBack: () => void
  onComplete: () => void
}

interface AttemptResult {
  isCorrect: boolean
  feedbackMessage: string
  nextAction: 'continue' | 'review'
}

type Screen = 'story' | 'lesson' | 'challenge'

function IslandMap({ onBack, onComplete }: IslandMapProps) {
  const [sceneIndex, setSceneIndex] = useState(0)
  const [dialogueIndex, setDialogueIndex] = useState(0)
  const [screen, setScreen] = useState<Screen>('story')
  const [selectedOption, setSelectedOption] = useState('')
  const [attempt, setAttempt] = useState<AttemptResult | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [speaking, setSpeaking] = useState(false)
  const [mouthOpen, setMouthOpen] = useState(false)
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const speakTimerRef = useRef<ReturnType<typeof window.setTimeout> | null>(null)
  const wordTimerRef = useRef<ReturnType<typeof window.setTimeout> | null>(null)
  const fallbackTimerRef = useRef<ReturnType<typeof window.setInterval> | null>(null)
  const scene = island1Content.scenes[sceneIndex]
  const dialogue = scene.dialogue[dialogueIndex]
  const lesson = scene.lessonId
    ? island1Content.lessons.find((item) => item.id === scene.lessonId)
    : undefined
  const challenge = scene.challengeId
    ? island1Content.challenges.find((item) => item.id === scene.challengeId)
    : undefined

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
    const utterance = new SpeechSynthesisUtterance(text)
    const englishVoices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith('en'))
    utterance.lang = 'en-GB'
    utterance.voice = englishVoices.find((voice) => /daniel|google uk english male|ryan.*natural/i.test(voice.name))
      ?? englishVoices.find((voice) => voice.lang.toLowerCase().startsWith('en-gb'))
      ?? englishVoices[0]
      ?? null
    utterance.rate = 0.82
    utterance.pitch = 0.72
    utterance.onstart = () => {
      if (utteranceRef.current !== utterance) return
      setSpeaking(true)
      fallbackTimerRef.current = window.setInterval(() => setMouthOpen((open) => !open), 175)
    }
    utterance.onboundary = (event) => {
      if (utteranceRef.current !== utterance) return
      const word = text.slice(event.charIndex).match(/^[\w'-]+/)?.[0]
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
      const response = await fetch('http://localhost:8000/api/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId: challenge.id, selectedOptionId: selectedOption }),
      })
      const result = await response.json()
      if (!response.ok) {
        throw new Error(typeof result.detail === 'string' ? result.detail : 'Your answer could not be checked.')
      }
      setAttempt(result as AttemptResult)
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

      <section className="adventure-heading">
        <div><span className="eyebrow">THE ATLAS OF PLAY | FIRST VOYAGE</span><h1>Foundations Island</h1></div>
        <p>THE LOST PURPOSE<br /><span>Somewhere, the reason games matter has gone missing.</span></p>
      </section>

      <section className="world has-island-art" aria-label="A storybook view of Foundations Island">
        <ArchivistCharacter mouthOpen={mouthOpen} />
        <div className="scene-caption"><span>{String(sceneIndex + 1).padStart(2, '0')}</span><div><b>{scene.title.toUpperCase()}</b><small>{scene.location}</small></div></div>
        <div className="scene-hint">A story begins <span>v</span></div>
      </section>

      <section className={`story-panel${screen !== 'story' ? ' story-panel-expanded' : ''}`} aria-live="polite">
        <div className="dialogue-portrait" aria-hidden="true">{screen === 'story' ? (dialogue.speaker.toLowerCase().includes('archivist') ? 'A' : 'T') : screen === 'lesson' ? 'L' : '?'}</div>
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
            {attempt && <p role="status" className={`island1-feedback${attempt.isCorrect ? ' is-correct' : ''}`}>{attempt.feedbackMessage}</p>}
          </> : <><span>CONTENT UNAVAILABLE</span><p>The content for this scene could not be found.</p></>}
        </div>
        {screen === 'story' && <button className="voice-button" type="button" onClick={() => speaking ? stopVoice() : speak(dialogueIndex)} aria-label={speaking ? 'Stop voice' : 'Play dialogue voice'}>{speaking ? 'STOP VOICE' : 'PLAY VOICE'}</button>}
        {screen === 'story' ? <button className="continue-button" type="button" onClick={continueStory}><span>{continueLabel}</span><b>&gt;</b></button> : screen === 'lesson' ? <button className="complete-island-button" type="button" onClick={goToNextScene}>RETURN TO STORY <span>&gt;</span></button> : attempt?.nextAction === 'continue' ? <button className="complete-island-button" type="button" onClick={goToNextScene}>CONTINUE STORY <span>&gt;</span></button> : attempt ? <button className="complete-island-button" type="button" onClick={retryAnswer}>TRY AGAIN</button> : <button className="complete-island-button" type="button" disabled={!selectedOption || submitting} onClick={() => void submitAnswer()}>{submitting ? 'CHECKING…' : 'CHECK ANSWER'}</button>}
      </section>

      <footer className="adventure-footer"><span>*</span> RESTORE THE RECORDS. FIND THE WAY FORWARD.<span>*</span></footer>
    </main>
  )
}

export default IslandMap
