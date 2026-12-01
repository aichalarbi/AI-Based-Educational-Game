
import { islands } from '../data/islands'
import Island from './Island'

function IslandMap() {
  return (
    <div className="map-page">

      <header className="top-bar">
        <div className="brand">
          <span className="brand-symbol">✦</span>
          <span>KNOWLEDGE ISLANDS</span>
        </div>

        <div className="player-info">
          <span>⭐ 0 XP</span>
          <span>LEVEL 01</span>
        </div>
      </header>

      <section className="map-heading">
        <span className="eyebrow">YOUR LEARNING ADVENTURE</span>
        <h1>Explore the Unknown</h1>
        <p>
          Every island holds new knowledge.
          Follow the path and discover your potential.
        </p>
      </section>

      <section className="journey-map">
        <div className="journey-path" aria-hidden="true" />

        {islands.map((island, index) => (
          <Island
            key={island.id}
            island={island}
            index={index}
          />
        ))}
      </section>

      <footer className="map-footer">
        <span>✦ YOUR JOURNEY STARTS HERE ✦</span>
      </footer>

    </div>
  )
}

export default IslandMap
