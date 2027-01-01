import type { PlayerStats } from '../api/missions'

interface XpBarProps {
  stats: PlayerStats
  compact?: boolean
}

function XpBar({ stats, compact = false }: XpBarProps) {
  const range = Math.max(1, stats.nextLevelXp - stats.levelStartXp)
  const progress = Math.min(100, Math.max(0, ((stats.xp - stats.levelStartXp) / range) * 100))

  return (
    <div className={`xp-summary${compact ? ' xp-summary-compact' : ''}`} aria-label={`Level ${stats.level}, ${stats.xp} total XP`}>
      <div className="xp-summary-labels">
        <strong>LEVEL {stats.level}</strong>
        <span>{stats.xp} XP</span>
      </div>
      <div
        className="xp-track"
        role="progressbar"
        aria-label="Progress to next level"
        aria-valuemin={stats.levelStartXp}
        aria-valuemax={stats.nextLevelXp}
        aria-valuenow={stats.xp}
      >
        <span style={{ width: `${progress}%` }} />
      </div>
      <small>{Math.max(0, stats.nextLevelXp - stats.xp)} XP to level {stats.level + 1}</small>
    </div>
  )
}

export default XpBar
