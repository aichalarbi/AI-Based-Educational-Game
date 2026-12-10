import { useEffect, useRef, useState, type CSSProperties } from 'react'

interface IslandHubProps {
  firstIslandComplete: boolean
  onSelectIsland: (id: number) => void
}

const islandInfo = [
  { id: 1, title: 'Foundations Island', subtitle: 'The Lost Purpose', detail: 'Restore the archive records and uncover why the bridges are vanishing.', icon: 'I', tone: 'foundations' },
  { id: 2, title: 'Design Island', subtitle: 'A New Blueprint', detail: 'Discover the ideas behind purposeful game design.', icon: 'II', tone: 'design' },
  { id: 3, title: 'Island Three', subtitle: 'Next stage of the journey', detail: 'Continue your learning journey.', icon: 'III', tone: 'world' },
  { id: 4, title: 'The Final Island', subtitle: 'The Atlas of Play', detail: 'Bring your knowledge together for the final challenge.', icon: 'IV', tone: 'final' },
]

function IslandHub({ firstIslandComplete, onSelectIsland }: IslandHubProps) {
  const [zooming, setZooming] = useState(false)
  const [zoomOrigin, setZoomOrigin] = useState({ left: 0, top: 0, width: 0, height: 0 })
  const zoomTimer = useRef<ReturnType<typeof window.setTimeout> | null>(null)
  const unlockedThrough = firstIslandComplete ? 2 : 1

  useEffect(() => () => {
    if (zoomTimer.current !== null) window.clearTimeout(zoomTimer.current)
  }, [])

  const enterIsland = (id: number) => {
    if (id !== 1) {
      onSelectIsland(id)
      return
    }
    if (zooming) return
    const node = document.querySelector('.hub-island.foundations .island-node')
    const rect = node?.getBoundingClientRect()
    if (rect) setZoomOrigin({ left: rect.left, top: rect.top, width: rect.width, height: rect.height })
    setZooming(true)
    zoomTimer.current = window.setTimeout(() => onSelectIsland(id), 850)
  }

  const zoomStyle = {
    '--zoom-start-left': `${zoomOrigin.left}px`,
    '--zoom-start-top': `${zoomOrigin.top}px`,
    '--zoom-start-width': `${zoomOrigin.width}px`,
    '--zoom-start-height': `${zoomOrigin.height}px`,
  } as CSSProperties & Record<string, string>

  return (
    <main className={`hub-page${zooming ? ' is-zooming' : ''}`} style={zoomStyle}>
      <header className="top-bar">
        <div className="brand"><span className="brand-symbol">*</span><span>KNOWLEDGE ISLANDS</span></div>
        <div className="player-info"><span>{firstIslandComplete ? 'ISLAND 01 RESTORED' : 'YOUR JOURNEY BEGINS'}</span><span>CHAPTER 01 / 04</span></div>
      </header>

      <section className="hub-heading">
        <span className="eyebrow">THE ATLAS OF PLAY</span>
        <h1>Choose your next discovery</h1>
        <p>Each island reveals a piece of the mystery. Complete one to open the path ahead.</p>
      </section>

      <section className="island-journey" aria-label="Island progression">
        <div className="hub-path" aria-hidden="true"><span className={firstIslandComplete ? 'path-progress complete' : 'path-progress'} /></div>
        {islandInfo.map((island) => {
          const complete = island.id === 1 && firstIslandComplete
          const locked = island.id > unlockedThrough
          const available = !locked
          return (
            <article key={island.id} className={`hub-island ${island.tone} ${locked ? 'is-locked' : ''} ${complete ? 'is-complete' : ''}`}>
              <button
                className="island-node"
                type="button"
                disabled={locked}
                onClick={() => enterIsland(island.id)}
                aria-label={locked ? `${island.title}, locked` : `${island.title}, ${complete ? 'complete' : 'available'}`}
              >
                <span className="node-orbit" /><span className="node-art">
                  {island.id === 1 ? <img src="/images/Enchanted%20Floating%20Library%20at%20Twilight.png" alt="" /> : <><i /><b /><em /></>}
                </span>
                <span className="node-number">{island.icon}</span>
                {locked && <span className="node-lock" aria-hidden="true">LOCKED</span>}
                {complete && <span className="node-check" aria-hidden="true">DONE</span>}
              </button>
              <div className="hub-card-copy">
                <span className="hub-island-index">ISLAND 0{island.id} | {complete ? 'RESTORED' : available ? 'AVAILABLE' : 'SEALED'}</span>
                <h2>{island.title}</h2><h3>{island.subtitle}</h3>
                <p>{island.detail}</p>
                {available && <button className="hub-enter" type="button" onClick={() => enterIsland(island.id)}>{island.id === 1 ? 'ENTER ISLAND' : 'PATH OPEN'} <span>&gt;</span></button>}
              </div>
            </article>
          )
        })}
      </section>

      <footer className="adventure-footer"><span>*</span> {firstIslandComplete ? 'A NEW PATH HAS EMERGED FROM THE FOG.' : 'RESTORE THE FIRST RECORD TO REVEAL THE WAY.'}<span>*</span></footer>
    </main>
  )
}

export default IslandHub
