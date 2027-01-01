import { useState, type FormEvent } from 'react'
import { authenticate, getPlayerProgress, type Player, type PlayerStats } from '../api/missions'
import XpBar from './XpBar'
import './PlayerPages.css'

interface AccountPageProps {
  player: Player | null
  stats: PlayerStats | null
  onAuthenticated: (player: Player, stats: PlayerStats) => void
  onLogout: () => void
  onGuest: () => void
}

function AccountPage({ player, stats, onAuthenticated, onLogout, onGuest }: AccountPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    setSubmitting(true)
    setError('')
    try {
      const auth = await authenticate(mode, username.trim(), password)
      const progress = await getPlayerProgress()
      onAuthenticated(auth.player, progress.stats)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not sign in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="player-page">
      <header className="top-bar">
        <button className="brand back-to-map" type="button" onClick={onGuest}>
          <span className="brand-symbol">*</span><span>KNOWLEDGE ISLANDS</span>
        </button>
        {player && <button className="player-nav-button" type="button" onClick={onLogout}>LOG OUT</button>}
      </header>

      {player && stats ? (
        <section className="player-card" aria-labelledby="account-title">
          <span className="eyebrow">YOUR ACCOUNT</span>
          <h1 id="account-title">Welcome, {player.username}</h1>
          <p>Your discoveries and XP are saved to your account.</p>
          <XpBar stats={stats} />
          <button className="player-primary" type="button" onClick={onGuest}>RETURN TO YOUR ISLANDS</button>
        </section>
      ) : (
        <section className="player-card" aria-labelledby="account-title">
          <span className="eyebrow">SAVE YOUR JOURNEY</span>
          <h1 id="account-title">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
          <p>Sign in to save progress, earn XP, and appear on the leaderboard. You can also keep playing as a guest.</p>
          <div className="account-tabs" role="group" aria-label="Account action">
            <button type="button" className={mode === 'login' ? 'is-active' : ''} onClick={() => { setMode('login'); setError('') }}>LOG IN</button>
            <button type="button" className={mode === 'register' ? 'is-active' : ''} onClick={() => { setMode('register'); setError('') }}>CREATE ACCOUNT</button>
          </div>
          <form className="account-form" onSubmit={(event) => void submit(event)}>
            <label htmlFor="account-username">Username</label>
            <input id="account-username" name="username" autoComplete="username" minLength={3} maxLength={30} pattern="[A-Za-z0-9_-]+" required value={username} onChange={(event) => setUsername(event.target.value)} />
            <label htmlFor="account-password">Password</label>
            <input id="account-password" name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'register' ? 8 : undefined} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} />
            {error && <p className="player-error" role="alert">{error}</p>}
            <button className="player-primary" type="submit" disabled={submitting}>{submitting ? 'PLEASE WAIT…' : mode === 'login' ? 'LOG IN' : 'CREATE ACCOUNT'}</button>
          </form>
          <button className="player-secondary" type="button" onClick={onGuest}>CONTINUE AS GUEST</button>
        </section>
      )}
    </main>
  )
}

export default AccountPage
