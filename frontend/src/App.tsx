
import { useState } from 'react'
import './App.css'
import DesignIsland from './components/DesignIsland'
import IslandHub from './components/IslandHub'
import IslandMap from './components/IslandMap'
import { islands } from './data/islands'
import island3Content from './content/island3'
import island4Content from './content/island4'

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

  const completeFirstIsland = () => {
    localStorage.setItem('foundations-island-complete', 'true')
    setFirstIslandComplete(true)
    setActiveIsland(null)
  }

  if (activeIsland === firstIsland.id) {
    return <IslandMap onBack={() => setActiveIsland(null)} onComplete={completeFirstIsland} />
  }

  if (activeIsland === secondIsland.id) {
    return (
      <DesignIsland
        onBack={() => setActiveIsland(null)}
        onComplete={() => {
          localStorage.setItem('design-island-complete', 'true')
          setSecondIslandComplete(true)
          setActiveIsland(null)
        }}
      />
    )
  }

  if (activeIsland === islands[2].id || activeIsland === islands[3].id) {
    const isThirdIsland = activeIsland === islands[2].id
    const islandNumber = isThirdIsland ? 3 : 4
    return (
      <DesignIsland
        islandNumber={islandNumber}
        islandTitle={isThirdIsland ? 'THE HALL OF FORGOTTEN PORTRAITS' : 'THE TRIAL OF THE ATLAS'}
        heading={isThirdIsland ? 'The Hall of Forgotten Portraits' : 'The Trial of the Atlas'}
        description={isThirdIsland
          ? 'Restore the forgotten records and bring balance back to the games.'
          : 'Face the final trials and restore the Atlas of Play.'}
        content={isThirdIsland ? island3Content : island4Content}
        onBack={() => setActiveIsland(null)}
        onComplete={() => {
          if (isThirdIsland) {
            localStorage.setItem('portraits-island-complete', 'true')
            setThirdIslandComplete(true)
          } else {
            localStorage.setItem('atlas-island-complete', 'true')
            setFourthIslandComplete(true)
          }
          setActiveIsland(null)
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
    />
  )
}

export default App
