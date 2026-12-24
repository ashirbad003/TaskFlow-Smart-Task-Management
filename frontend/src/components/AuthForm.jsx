import { useState } from 'react'
import { Check } from 'lucide-react'
import { authApi } from '../api/tasks'
import ThemeToggle from './ThemeToggle'

export default function AuthForm({ onAuthenticated, theme, onToggleTheme }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const registering = mode === 'register'

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const user = registering
        ? await authApi.register({ email, password })
        : await authApi.login({ email, password })
      onAuthenticated(user)
    } catch (requestError) {
      setError(requestError.message || 'Sign in could not be completed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-atmosphere" aria-hidden="true">
        <span className="auth-orb auth-orb-one" />
        <span className="auth-orb auth-orb-two" />
        <span className="auth-orb auth-orb-three" />
        <span className="auth-grid-glow" />
      </div>
      <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-brand" aria-label="TaskFlow">
          <span className="brand-mark"><Check size={19} strokeWidth={3} /></span>
          <span>taskflow<span className="brand-period">.</span></span>
        </div>
        <span className="eyebrow auth-eyebrow">PERSONAL WORKSPACE <span className="auth-eyebrow-dot" /></span>
        <h1 id="auth-title">{registering ? 'Create your account' : 'Welcome back'}</h1>
        <p className="auth-intro">
          {registering ? 'Sign up to keep your tasks private and organized.' : 'Sign in to continue to your private workspace.'}
        </p>

        <form className="auth-form" onSubmit={submit}>
          <label className="form-field">
            <span>Email address</span>
            <input
              autoComplete="email"
              autoFocus
              type="email"
              name="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={254}
              required
            />
          </label>
          <label className="form-field">
            <span>Password</span>
            <input
              autoComplete={registering ? 'new-password' : 'current-password'}
              type="password"
              name="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={12}
              maxLength={72}
              required
            />
          </label>
          {registering && <p className="auth-hint">Use at least 12 characters. Passwords are securely hashed.</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Please wait…' : registering ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="auth-switch">
          {registering ? 'Already have an account?' : 'New to TaskFlow?'}
          {' '}
          <button
            className="text-button"
            type="button"
            onClick={() => {
              setError('')
              setPassword('')
              setMode(registering ? 'login' : 'register')
            }}
          >
            {registering ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </section>
    </main>
  )
}
