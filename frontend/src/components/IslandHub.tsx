import { useEffect, useRef, useState, type CSSProperties } from 'react'
import './IslandHub.css'
import { islands } from '../data/islands'
import type { Player, PlayerStats } from '../api/missions'
import XpBar from './XpBar'

interface IslandHubProps {
  firstIslandComplete: boolean
  secondIslandComplete: boolean
  thirdIslandComplete: boolean
  fourthIslandComplete: boolean
  player: Player | null
  stats: PlayerStats | null
  onSelectIsland: (id: number) => void
  onOpenAccount: () => void
  onOpenLeaderboard: () => void
}

function IslandHub({ firstIslandComplete, secondIslandComplete, thirdIslandComplete, fourthIslandComplete, player, stats, onSelectIsland, onOpenAccount, onOpenLeaderboard }: IslandHubProps) {
  const firstIsland = islands[0]
  const [zooming, setZooming] = useState(false)
  const [zoomOrigin, setZoomOrigin] = useState({ left: 0, top: 0, width: 0, height: 0 })
  const zoomTimer = useRef<ReturnType<typeof window.setTimeout> | null>(null)
  const firstIslandNode = useRef<HTMLButtonElement>(null)
  const completed = [firstIslandComplete, secondIslandComplete, thirdIslandComplete, fourthIslandComplete]

  useEffect(() => () => {
    if (zoomTimer.current !== null) window.clearTimeout(zoomTimer.current)
  }, [])

  const enterIsland = (id: number) => {
    if (id !== firstIsland.id) {
      onSelectIsland(id)
      return
    }
    if (zooming) return
    const rect = firstIslandNode.current?.getBoundingClientRect()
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
        <div className="hub-header-actions">
          {player && stats && <XpBar stats={stats} compact />}
          <button type="button" className="hub-header-button" onClick={onOpenLeaderboard}>LEADERBOARD</button>
          <button type="button" className="hub-header-button" onClick={onOpenAccount}>{player ? player.username.toUpperCase() : 'LOG IN'}</button>
          <div className="player-info"><span>{fourthIslandComplete ? 'ALL ISLANDS RESTORED' : thirdIslandComplete ? 'ISLAND 03 RESTORED' : secondIslandComplete ? 'ISLAND 02 RESTORED' : firstIslandComplete ? 'ISLAND 01 RESTORED' : 'YOUR JOURNEY BEGINS'}</span><span>CHAPTER 01 / 04</span></div>
        </div>
      </header>

      <section className="hub-heading">
        <span className="eyebrow">THE ATLAS OF PLAY</span>
        <h1>Choose your next discovery</h1>
        <p>Each island reveals a piece of the mystery. Complete one to open the path ahead.</p>
      </section>

      <section className="island-journey" aria-label="Island progression">
        <div className="hub-path" aria-hidden="true"><span className={firstIslandComplete ? 'path-progress complete' : 'path-progress'} /></div>
        {islands.map((island) => {
          const isFirstIsland = island.id === firstIsland.id
          const complete = completed[island.id - 1]
          const locked = false
          const available = true
          return (
            <article key={island.id} className={`hub-island ${island.artwork ? 'has-artwork' : island.position} ${isFirstIsland ? 'foundations' : ''} ${locked ? 'is-locked' : ''} ${complete ? 'is-complete' : ''}`}>
              <button
                className="island-node"
                ref={isFirstIsland ? firstIslandNode : undefined}
                type="button"
                disabled={locked}
                onClick={() => enterIsland(island.id)}
                aria-label={locked ? `${island.title}, locked` : `${island.title}, ${complete ? 'complete' : 'available'}`}
              >
                <span className="node-orbit" /><span className="node-art">
                  {island.artwork ? <img src={island.artwork} alt="" /> : <><i /><b /><em /></>}
                </span>
                <span className="node-number">{island.icon}</span>
                {locked && <span className="node-lock" aria-hidden="true">LOCKED</span>}
                {complete && <span className="node-check" aria-hidden="true">DONE</span>}
              </button>
              <div className="hub-card-copy">
                <span className="hub-island-index">ISLAND 0{island.id} | {complete ? 'RESTORED' : available ? 'AVAILABLE' : 'SEALED'}</span>
                <h2>{island.title}</h2>
                <p>{island.description}</p>
                {available && <button className="hub-enter" type="button" onClick={() => enterIsland(island.id)}>{isFirstIsland ? 'ENTER ISLAND' : 'PATH OPEN'} <span>&gt;</span></button>}
              </div>
            </article>
          )
        })}
      </section>

      <footer className="adventure-footer"><span>*</span> {fourthIslandComplete ? 'THE ATLAS OF PLAY IS RESTORED.' : thirdIslandComplete ? 'THE FINAL TRIAL AWAITS.' : secondIslandComplete ? 'THE HALL OF PORTRAITS IS OPEN.' : firstIslandComplete ? 'A NEW PATH HAS EMERGED FROM THE FOG.' : 'RESTORE THE FIRST RECORD TO REVEAL THE WAY.'}<span>*</span></footer>
    </main>
  )
}

export default IslandHub
