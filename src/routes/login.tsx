import { Link, createFileRoute } from '@tanstack/react-router'
import { Github } from 'lucide-react'
import { useState } from 'react'

import AuthCard from '../components/auth/AuthCard'
import { AuthRequestError, login, oauthUrl } from '../lib/auth'
import type { FormEvent } from 'react'

export const Route = createFileRoute('/login')({ component: LoginPage })

function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSignedIn, setIsSignedIn] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsSignedIn(false)
    setIsSubmitting(true)

    try {
      await login({ email: email.trim(), password })
      setPassword('')
      setIsSignedIn(true)
    } catch (requestError) {
      if (
        requestError instanceof AuthRequestError &&
        requestError.status === 404
      ) {
        setError(
          'Check your email and password, and make sure your email has been verified.',
        )
      } else if (requestError instanceof AuthRequestError) {
        setError(requestError.message)
      } else {
        setError(
          "We couldn't reach QuizMe. Check your connection and try again.",
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthCard
      eyebrow="Welcome back"
      title="Sign in to QuizMe"
      description="Pick up where you left off and keep your learning in motion."
    >
      {isSignedIn && (
        <div className="auth-notice auth-notice-success" role="status">
          You're signed in. <Link to="/quiz">Start a quiz</Link>
        </div>
      )}
      {error && (
        <div className="auth-notice auth-notice-error" role="alert">
          {error}
        </div>
      )}

      <div className="auth-stack">
        <a
          href={oauthUrl('/oauth2/authorization/github')}
          className="auth-oauth-button"
        >
          <Github size={19} aria-hidden="true" />
          Continue with GitHub
        </a>

        <div className="auth-divider">
          <span>or sign in with email</span>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-field">
            <span className="auth-label">Email</span>
            <input
              className="auth-input"
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>

          <label className="auth-field">
            <span className="auth-label">Password</span>
            <input
              className="auth-input"
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>

          <button className="auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>

      <p className="auth-hint">
        Verify your email address before signing in with a password.
      </p>
      <p className="auth-switch">
        New to QuizMe? <Link to="/register">Create an account</Link>
      </p>
    </AuthCard>
  )
}
