import { useCallback, useEffect, useRef, useState } from 'react'
import ArchivistCharacter from './ArchivistCharacter'

const story = [
  { speaker: 'THE ARCHIVIST', text: "The bridges have been disappearing one by one. Finding a crossing still intact is unusual." },
  { speaker: 'THE ARCHIVIST', text: 'The archive is intact, but its records have lost something important: why these games were created.' },
  { speaker: 'THE ARCHIVIST', text: 'Recover the missing purposes and we may find out who or what is erasing the routes.' },
]

interface IslandMapProps {
  onBack: () => void
  onComplete: () => void
}

function IslandMap({ onBack, onComplete }: IslandMapProps) {
  const [dialogueIndex, setDialogueIndex] = useState(0)
  const [speaking, setSpeaking] = useState(false)
  const [mouthOpen, setMouthOpen] = useState(false)
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const speakTimerRef = useRef<ReturnType<typeof window.setTimeout> | null>(null)
  const wordTimerRef = useRef<ReturnType<typeof window.setTimeout> | null>(null)
  const fallbackTimerRef = useRef<ReturnType<typeof window.setInterval> | null>(null)
  const dialogue = story[dialogueIndex]

  const clearMouthTimers = useCallback(() => {
    if (wordTimerRef.current !== null) window.clearTimeout(wordTimerRef.current)
    if (fallbackTimerRef.current !== null) window.clearInterval(fallbackTimerRef.current)
    wordTimerRef.current = null
    fallbackTimerRef.current = null
  }, [])

  const speak = (index: number) => {
    if (!('speechSynthesis' in window)) return
    if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current)
    utteranceRef.current = null
    window.speechSynthesis.cancel()
    window.speechSynthesis.resume()
    clearMouthTimers()
    setSpeaking(false)
    setMouthOpen(false)
    const utterance = new SpeechSynthesisUtterance(story[index].text)
    const voices = window.speechSynthesis.getVoices()
    const englishVoices = voices.filter((voice) => voice.lang.toLowerCase().startsWith('en'))
    const archivistVoice = englishVoices.find((voice) => /daniel|google uk english male|ryan.*natural/i.test(voice.name))
      ?? englishVoices.find((voice) => voice.lang.toLowerCase().startsWith('en-gb'))
      ?? englishVoices[0]
    utterance.lang = 'en-GB'
    utterance.voice = archivistVoice ?? null
    utterance.rate = 0.82
    utterance.pitch = 0.72
    utterance.onstart = () => {
      if (utteranceRef.current !== utterance) return
      setSpeaking(true)
      fallbackTimerRef.current = window.setInterval(() => setMouthOpen((open) => !open), 175)
    }
    utterance.onboundary = (event) => {
      if (utteranceRef.current !== utterance) return
      const word = story[index].text.slice(event.charIndex).match(/^[\w'-]+/)?.[0]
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

  const continueStory = () => {
    const nextIndex = dialogueIndex + 1
    if (nextIndex >= story.length) return
    setDialogueIndex(nextIndex)
    speak(nextIndex)
  }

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

      <section className={`world has-island-art${speaking ? ' is-speaking' : ''}`} aria-label="A storybook view of Foundations Island">
        <div className="world-stars" />
        <div className="moon" />
        <div className="cloud cloud-one" /><div className="cloud cloud-two" />
        <div className="mist mist-one" /><div className="mist mist-two" />
        <div className="water water-back" /><div className="water water-front" />
        <div className="island-shadow" />
        <div className="island-land">
          <div className="island-side" />
          <div className="grass-top" />
          <div className="shore shore-one" /><div className="shore shore-two" />
        </div>
        <div className="waterfalls" aria-hidden="true"><i /><i /><i /><b /></div>

        <div className="mountain mountain-back"><i /><b /></div>
        <div className="mountain mountain-front"><i /><b /></div>
        <div className="archive-tower"><div className="tower-roof" /><div className="tower-cap" /><div className="tower-body"><span>*</span><i /><i /><i /></div><div className="tower-door" /></div>
        <div className="archive-sign">ARCHIVE<br />OF LOST RECORDS</div>
        <div className="tree tree-one"><i /><b /></div><div className="tree tree-two"><i /><b /></div><div className="tree tree-three"><i /><b /></div>
        <div className="record-stack"><i /><i /><i /><span>?</span></div>
        <div className="bridge"><i /><i /><i /><i /><i /><b /></div>

        <ArchivistCharacter mouthOpen={mouthOpen} />
        <div className="scene-caption"><span>01</span><div><b>THE SILENT BRIDGE</b><small>Archive Entrance | Dusk</small></div></div>
        <div className="scene-hint">A story begins <span>v</span></div>
      </section>

      <section className="story-panel" aria-live="polite">
        <div className="dialogue-portrait" aria-hidden="true">{dialogue.speaker === 'THE ARCHIVIST' ? 'A' : 'T'}</div>
        <div className="dialogue-copy"><span>{dialogue.speaker}</span><p>{dialogue.text}</p></div>
        <button className="voice-button" onClick={() => { if (speaking) { utteranceRef.current = null; window.speechSynthesis.cancel(); clearMouthTimers(); setSpeaking(false); setMouthOpen(false) } else speak(dialogueIndex) }} aria-label={speaking ? 'Stop voice' : 'Play dialogue voice'}>
          {speaking ? 'STOP VOICE' : 'PLAY VOICE'}
        </button>
        {dialogueIndex === story.length - 1 ? (
          <button className="complete-island-button" onClick={onComplete}>COMPLETE ISLAND <span>&gt;</span></button>
        ) : (
          <button className="continue-button" onClick={continueStory} aria-label="Continue dialogue">
            <span>CONTINUE</span><b>&gt;</b>
          </button>
        )}
      </section>

      <footer className="adventure-footer"><span>*</span> RESTORE THE RECORDS. FIND THE WAY FORWARD.<span>*</span></footer>
    </main>
  )
}

export default IslandMap
