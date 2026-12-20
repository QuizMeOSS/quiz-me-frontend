import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import AuthCard from '../components/auth/AuthCard'
import { AuthRequestError, register } from '../lib/auth'
import type { FormEvent } from 'react'

export const Route = createFileRoute('/register')({ component: RegisterPage })

function RegisterPage() {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [verificationEmail, setVerificationEmail] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setVerificationEmail('')

    if (password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }

    setIsSubmitting(true)

    try {
      await register({
        username: username.trim(),
        email: email.trim(),
        password,
      })
      setVerificationEmail(email.trim())
      setPassword('')
      setConfirmPassword('')
    } catch (requestError) {
      if (requestError instanceof AuthRequestError) {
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
      eyebrow="Get started"
      title="Create your account"
      description="Build a question pool and make what you study easier to remember."
    >
      {verificationEmail && (
        <div className="auth-notice auth-notice-success" role="status">
          <strong>Check your inbox.</strong> We sent a verification link to{' '}
          {verificationEmail}. Verify your email before signing in.
        </div>
      )}
      {error && (
        <div className="auth-notice auth-notice-error" role="alert">
          {error}
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-field">
          <span className="auth-label">Username</span>
          <input
            className="auth-input"
            type="text"
            name="username"
            autoComplete="nickname"
            required
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </label>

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
            autoComplete="new-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        <label className="auth-field">
          <span className="auth-label">Confirm password</span>
          <input
            className="auth-input"
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
        </label>

        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="auth-hint">
        Already use GitHub with this email? QuizMe will link it to the same
        account.
      </p>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthCard>
  )
}
