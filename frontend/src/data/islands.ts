/**
 * Temporary data for our Knowledge Islands map.
 * Replace these names and descriptions when the team provides the final learning content.
 */

export type IslandStatus = 'available' | 'locked'

export interface LearningIsland {
  id: number
  title: string
  description: string
  icon: string
  status: IslandStatus
  position: 'left' | 'right'
  artwork?: string
}

export const islands: LearningIsland[] = [
  {
    id: 1,
    title: 'The Beginning',
    description: 'Discover the world of Serious Games.',
    icon: '🌱',
    status: 'available',
    position: 'left',
    artwork: '/images/Enchanted%20Floating%20Library%20at%20Twilight.png',
  },
  {
    id: 2,
    title: 'Island Two',
    description: 'A new area of knowledge awaits.',
    icon: '🔮',
    status: 'locked',
    position: 'right',
    artwork: '/images/island2.png',
  },
  {
    id: 3,
    title: 'Island Three',
    description: 'Continue your learning journey.',
    icon: '🏛️',
    status: 'locked',
    position: 'left',
    artwork: '/images/island3.png',
  },
  {
    id: 4,
    title: 'The Final Island',
    description: 'Prepare for your final challenge.',
    icon: '🏆',
    status: 'locked',
    position: 'right',
    artwork: '/images/island4.png',
  },
]
