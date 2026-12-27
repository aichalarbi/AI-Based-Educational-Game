
import { useCallback, useEffect, useState } from 'react'
import './App.css'
import AccountPage from './components/AccountPage'
import DesignIsland from './components/DesignIsland'
import IslandHub from './components/IslandHub'
import IslandMap from './components/IslandMap'
import LeaderboardPage from './components/LeaderboardPage'
import { islands } from './data/islands'
import island3Content from './content/island3'
import island4Content from './content/island4'
import { apiFetch, authExpiredEvent, getPlayerProgress, type Player, type PlayerStats } from './api/missions'

type HubPage = 'islands' | 'account' | 'leaderboard'

function App() {
  const firstIsland = islands[0]
  const secondIsland = islands[1]
  const [firstIslandComplete, setFirstIslandComplete] = useState(
    () => localStorage.getItem('foundations-island-complete') === 'true',
  )
  const [secondIslandComplete, setSecondIslandComplete] = useState(
    () => localStorage.getItem('design-island-complete') === 'true',
  )
  const [thirdIslandComplete, setThirdIslandComplete] = useState(
    () => localStorage.getItem('portraits-island-complete') === 'true',
  )
  const [fourthIslandComplete, setFourthIslandComplete] = useState(
    () => localStorage.getItem('atlas-island-complete') === 'true',
  )
  const [activeIsland, setActiveIsland] = useState<number | null>(null)
  const [hubPage, setHubPage] = useState<HubPage>('islands')
  const [player, setPlayer] = useState<Player | null>(null)
  const [stats, setStats] = useState<PlayerStats | null>(null)

  const refreshProgress = useCallback(async () => {
    if (!localStorage.getItem('knowledge-islands-token')) return
    try {
      const progress = await getPlayerProgress()
      setPlayer(progress.player)
      setStats(progress.stats)
      setFirstIslandComplete(Boolean(progress.missions.find((mission) => mission.missionId === 'foundations-island')?.completed))
      setSecondIslandComplete(Boolean(progress.missions.find((mission) => mission.missionId === 'design-island')?.completed))
      setThirdIslandComplete(Boolean(progress.missions.find((mission) => mission.missionId === 'portrait-island')?.completed))
      setFourthIslandComplete(Boolean(progress.missions.find((mission) => mission.missionId === 'atlas-island')?.completed))
    } catch {
      // The hub remains usable as a guest if the account service is unavailable.
    }
  }, [])

  useEffect(() => {
    const expireSession = () => {
      setPlayer(null)
      setStats(null)
      setActiveIsland(null)
      setHubPage('account')
    }
    window.addEventListener(authExpiredEvent, expireSession)
    void Promise.resolve().then(refreshProgress)
    return () => window.removeEventListener(authExpiredEvent, expireSession)
  }, [refreshProgress])

  const completeFirstIsland = () => {
    localStorage.setItem('foundations-island-complete', 'true')
    setFirstIslandComplete(true)
    setActiveIsland(null)
    void refreshProgress()
  }

  const logout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' })
    } catch {
      // The local session still needs to end if the backend is offline.
    }
    localStorage.removeItem('knowledge-islands-token')
    setPlayer(null)
    setStats(null)
    setHubPage('islands')
  }

  if (hubPage === 'account' && activeIsland === null) {
    return <AccountPage
      player={player}
      stats={stats}
      onAuthenticated={(authenticatedPlayer, playerStats) => {
        setPlayer(authenticatedPlayer)
        setStats(playerStats)
        void refreshProgress()
      }}
      onLogout={() => void logout()}
      onGuest={() => setHubPage('islands')}
    />
  }

  if (hubPage === 'leaderboard' && activeIsland === null) {
    return <LeaderboardPage onBack={() => setHubPage('islands')} />
  }

  if (activeIsland === firstIsland.id) {
    return <IslandMap onBack={() => setActiveIsland(null)} onComplete={completeFirstIsland} onStatsChange={setStats} stats={stats} />
  }

  if (activeIsland === secondIsland.id) {
    return (
      <DesignIsland
        key={secondIsland.id}
        onBack={() => setActiveIsland(null)}
        onStatsChange={setStats}
        stats={stats}
        onComplete={() => {
          localStorage.setItem('design-island-complete', 'true')
          setSecondIslandComplete(true)
          setActiveIsland(null)
          void refreshProgress()
        }}
      />
    )
  }

  if (activeIsland === islands[2].id || activeIsland === islands[3].id) {
    const isThirdIsland = activeIsland === islands[2].id
    const islandNumber = isThirdIsland ? 3 : 4
    return (
      <DesignIsland
        key={islandNumber}
        islandNumber={islandNumber}
        islandTitle={isThirdIsland ? 'THE HALL OF FORGOTTEN PORTRAITS' : 'THE TRIAL OF THE ATLAS'}
        heading={isThirdIsland ? 'The Hall of Forgotten Portraits' : 'The Trial of the Atlas'}
        description={isThirdIsland
          ? 'Restore the forgotten records and bring balance back to the games.'
          : 'Face the final trials and restore the Atlas of Play.'}
        content={isThirdIsland ? island3Content : island4Content}
        onBack={() => setActiveIsland(null)}
        onStatsChange={setStats}
        stats={stats}
        onComplete={() => {
          if (isThirdIsland) {
            localStorage.setItem('portraits-island-complete', 'true')
            setThirdIslandComplete(true)
          } else {
            localStorage.setItem('atlas-island-complete', 'true')
            setFourthIslandComplete(true)
          }
          setActiveIsland(null)
          void refreshProgress()
        }}
      />
    )
  }

  const selectedIsland = islands.find((island) => island.id === activeIsland)
  if (selectedIsland) {
    return (
      <main className="coming-soon-page">
        <button className="brand back-to-map" type="button" onClick={() => setActiveIsland(null)}>
          <span className="brand-symbol">*</span><span>BACK TO ISLANDS</span>
        </button>
        <section>
          <span className="eyebrow">PATH OPEN</span>
          <h1>{selectedIsland.title}</h1>
          <p>{selectedIsland.description}</p>
        </section>
      </main>
    )
  }

  return (
    <IslandHub
      firstIslandComplete={firstIslandComplete}
      secondIslandComplete={secondIslandComplete}
      thirdIslandComplete={thirdIslandComplete}
      fourthIslandComplete={fourthIslandComplete}
      onSelectIsland={setActiveIsland}
      player={player}
      stats={stats}
      onOpenAccount={() => setHubPage('account')}
      onOpenLeaderboard={() => setHubPage('leaderboard')}
    />
  )
}

export default App
