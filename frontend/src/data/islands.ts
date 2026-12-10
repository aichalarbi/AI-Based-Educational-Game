
/**
 * Temporary data for our Knowledge Islands map.
 * We can replace these names and descriptions
 * when the team provides the final learning content.
 */

export type IslandStatus = 'available' | 'locked'

export interface LearningIsland {
  id: number
  title: string
  description: string
  icon: string
  status: IslandStatus
  position: 'left' | 'right'
}

export const islands: LearningIsland[] = [
  {
    id: 1,
    title: 'Foundations Island - The Lost Purpose',
    description: 'Restore the lost purposes behind the games in the Archive of Lost Records.',
    icon: '🌱',
    status: 'available',
    position: 'left',
  },
  {
    id: 2,
    title: 'Island Two',
    description: 'A new area of knowledge awaits.',
    icon: '🔮',
    status: 'locked',
    position: 'right',
  },
  {
    id: 3,
    title: 'Island Three',
    description: 'Continue your learning journey.',
    icon: '🏛️',
    status: 'locked',
    position: 'left',
  },
  {
    id: 4,
    title: 'The Final Island',
    description: 'Prepare for your final challenge.',
    icon: '🏆',
    status: 'locked',
    position: 'right',
  },
]
