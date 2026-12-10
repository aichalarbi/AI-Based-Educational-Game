
import './App.css'
import { useState } from 'react'
import IslandHub from './components/IslandHub'
import IslandMap from './components/IslandMap'

function App() {
  const [firstIslandComplete, setFirstIslandComplete] = useState(() => localStorage.getItem('foundations-island-complete') === 'true')
  const [activeIsland, setActiveIsland] = useState<number | null>(null)

  const selectIsland = (id: number) => {
    setActiveIsland(id)
  }

  const completeFirstIsland = () => {
    localStorage.setItem('foundations-island-complete', 'true')
    setFirstIslandComplete(true)
    setActiveIsland(null)
  }

  if (activeIsland === 1) return <IslandMap onBack={() => setActiveIsland(null)} onComplete={completeFirstIsland} />
  if (activeIsland !== null) {
    return (
      <main className="coming-soon-page">
        <button className="brand back-to-map" type="button" onClick={() => setActiveIsland(null)}><span className="brand-symbol">*</span><span>BACK TO ISLANDS</span></button>
        <section><span className="eyebrow">PATH OPEN</span><h1>Design Island</h1><p>This island is ready for your next chapter. Its story is still being prepared.</p></section>
      </main>
    )
  }

  return <IslandHub firstIslandComplete={firstIslandComplete} onSelectIsland={selectIsland} />
}

export default App
