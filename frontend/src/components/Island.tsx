
import type { LearningIsland } from '../data/islands'

interface IslandProps {
  island: LearningIsland
  index: number
}

function Island({ island, index }: IslandProps) {
  const isLocked = island.status === 'locked'

  return (
    <article
      className={`island-row ${island.position}`}
      aria-label={`${island.title}, ${island.status}`}
    >
      <div className={`island-card ${isLocked ? 'locked' : 'available'}`}>
        <div className={`island-art island-art-${index + 1}`}>
          <span className="island-icon">{island.icon}</span>
          <span className="island-sparkle">✦</span>
        </div>

        <div className="island-info">
          <span className="island-number">
            ISLAND 0{island.id}
          </span>

          <h2>{island.title}</h2>

          <p>{island.description}</p>

          <span className={`island-status ${island.status}`}>
            {isLocked ? '🔒 Locked' : '✦ Available'}
          </span>
        </div>
      </div>
    </article>
  )
}

export default Island
