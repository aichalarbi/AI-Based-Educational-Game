export interface MissionChallenge {
  id: string
  conceptId: string
  title: string
  prompt: string
  options: Array<{ id: string; text: string }>
}

export interface Player {
  id: string
  username: string
  createdAt: string
}

export interface PlayerStats {
  xp: number
  level: number
  levelStartXp: number
  nextLevelXp: number
}

export interface PlayerProgress {
  player: Player
  stats: PlayerStats
  completedMissions: number
  solvedChallenges: number
  missions: Array<{
    missionId: string
    title: string
    totalChallenges: number
    solvedChallengeIds: string[]
    attempts: number
    correctAttempts: number
    completed: boolean
    xp: number
  }>
}

export interface LeaderboardEntry {
  rank: number
  username: string
  xp: number
  level: number
  completedMissions: number
}

export interface LeaderboardResponse {
  entries: LeaderboardEntry[]
  me: LeaderboardEntry | null
  totalPlayers: number
}

export interface AuthResponse {
  token: string
  player: Player
}

interface MissionResponse {
  id: string
  title: string
  description: string
  challenges: MissionChallenge[]
}

export const apiBase = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api'

export const authExpiredEvent = 'knowledge-islands:auth-expired'

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  const token = localStorage.getItem('knowledge-islands-token')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${apiBase}${path}`, { ...init, headers })
  if (response.status === 401 && token) {
    localStorage.removeItem('knowledge-islands-token')
    window.dispatchEvent(new Event(authExpiredEvent))
  }
  return response
}

export async function responseError(response: Response, fallback: string): Promise<Error> {
  try {
    const body = await response.json() as { detail?: unknown }
    if (typeof body.detail === 'string') return new Error(body.detail)
  } catch {
    // Keep the readable fallback when the server does not return JSON.
  }
  return new Error(fallback)
}

export async function authenticate(
  action: 'login' | 'register',
  username: string,
  password: string,
): Promise<AuthResponse> {
  const response = await apiFetch(`/auth/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  if (!response.ok) throw await responseError(response, 'Could not sign in. Please try again.')
  const auth = await response.json() as AuthResponse
  localStorage.setItem('knowledge-islands-token', auth.token)
  return auth
}

export async function getPlayerProgress(): Promise<PlayerProgress> {
  const response = await apiFetch('/players/me/progress')
  if (!response.ok) throw await responseError(response, 'Could not load your progress.')
  return response.json() as Promise<PlayerProgress>
}

export async function getLeaderboard(): Promise<LeaderboardResponse> {
  const response = await apiFetch('/leaderboard?limit=20')
  if (!response.ok) throw await responseError(response, 'Could not load the leaderboard.')
  return response.json() as Promise<LeaderboardResponse>
}

export async function getMissionChallenges(missionId: string, signal?: AbortSignal): Promise<MissionChallenge[]> {
  let response: Response
  try {
    response = await apiFetch(`/missions/${encodeURIComponent(missionId)}`, { signal })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new Error('The challenge service is offline. Start the backend, then try again.', { cause: error })
  }
  const result: MissionResponse | { detail?: unknown } = await response.json()

  if (!response.ok) {
    const detail = 'detail' in result && typeof result.detail === 'string' ? result.detail : null
    throw new Error(detail ?? `Could not load mission challenges (${response.status}).`)
  }

  if (!('challenges' in result) || !Array.isArray(result.challenges)) {
    throw new Error('The mission response did not contain a challenge list.')
  }

  return result.challenges
}
