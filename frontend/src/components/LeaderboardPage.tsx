import { useEffect, useState } from 'react'
import { getLeaderboard, type LeaderboardResponse } from '../api/missions'
import './PlayerPages.css'

interface LeaderboardPageProps {
  onBack: () => void
}

function LeaderboardPage({ onBack }: LeaderboardPageProps) {
  const [board, setBoard] = useState<LeaderboardResponse | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    void getLeaderboard()
      .then((result) => { if (active) setBoard(result) })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Could not load the leaderboard.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return (
    <main className="player-page leaderboard-page">
      <header className="top-bar">
        <button className="brand back-to-map" type="button" onClick={onBack}>
          <span className="brand-symbol">*</span><span>KNOWLEDGE ISLANDS</span>
        </button>
        <button className="player-nav-button" type="button" onClick={onBack}>BACK TO ISLANDS</button>
      </header>
      <section className="leaderboard-card" aria-labelledby="leaderboard-title">
        <span className="eyebrow">THE ATLAS OF PLAY</span>
        <h1 id="leaderboard-title">Leaderboard</h1>
        <p>Players ranked by XP, then islands completed.</p>
        {loading ? <p role="status">Loading scores…</p> : error ? <p className="player-error" role="alert">{error}</p> : board && board.entries.length === 0 ? <p>No registered players yet. Sign in and start earning XP.</p> : board && (
          <>
            <div className="leaderboard-table-wrap">
              <table className="leaderboard-table">
                <thead><tr><th scope="col">RANK</th><th scope="col">PLAYER</th><th scope="col">LEVEL</th><th scope="col">ISLANDS</th><th scope="col">XP</th></tr></thead>
                <tbody>{board.entries.map((entry) => <tr className={board.me?.username === entry.username ? 'is-you' : ''} key={`${entry.rank}-${entry.username}`}>
                  <td>#{entry.rank}</td><th scope="row">{entry.username}{board.me?.username === entry.username ? ' · YOU' : ''}</th><td>{entry.level}</td><td>{entry.completedMissions}</td><td>{entry.xp}</td>
                </tr>)}</tbody>
              </table>
            </div>
            <p className="leaderboard-total">{board.totalPlayers} registered {board.totalPlayers === 1 ? 'player' : 'players'}</p>
            {board.me && !board.entries.some((entry) => entry.username === board.me?.username) && <aside className="your-rank"><span>Your rank</span><strong>#{board.me.rank} · {board.me.username}</strong><span>{board.me.xp} XP</span></aside>}
          </>
        )}
      </section>
    </main>
  )
}

export default LeaderboardPage
