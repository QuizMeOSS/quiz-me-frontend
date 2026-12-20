import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import AuthCard from '../components/auth/AuthCard'
import { AuthRequestError, verifyEmail } from '../lib/auth'

export const Route = createFileRoute('/verify-email')({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === 'string' ? search.token : undefined,
  }),
  component: VerifyEmailPage,
})

function VerifyEmailPage() {
  const { token } = Route.useSearch()
  const [status, setStatus] = useState<
    'checking' | 'verified' | 'failed' | 'missing'
  >('checking')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    if (!token) {
      setStatus('missing')
      return () => {
        active = false
      }
    }

    verifyEmail(token)
      .then(() => {
        if (active) {
          setStatus('verified')
        }
      })
      .catch((requestError: unknown) => {
        if (!active) {
          return
        }

        if (requestError instanceof AuthRequestError) {
          setError(
            requestError.status === 400
              ? 'This verification link is invalid or expired. Register again to request a new link.'
              : requestError.message,
          )
        } else {
          setError(
            "We couldn't reach QuizMe. Check your connection and try again.",
          )
        }
        setStatus('failed')
      })

    return () => {
      active = false
    }
  }, [token])

  return (
    <AuthCard
      eyebrow="Email verification"
      title="Confirm your email"
      description="We’ll activate your account as soon as your email address is confirmed."
    >
      {status === 'checking' && (
        <p className="auth-notice" role="status">
          Verifying your email…
        </p>
      )}
      {status === 'verified' && (
        <div className="auth-notice auth-notice-success" role="status">
          Your email is verified. <Link to="/login">Sign in to QuizMe</Link>
        </div>
      )}
      {status === 'missing' && (
        <div className="auth-notice auth-notice-error" role="alert">
          No verification token was found. Open the link in your email or{' '}
          <Link to="/register">create an account</Link>.
        </div>
      )}
      {status === 'failed' && (
        <div className="auth-notice auth-notice-error" role="alert">
          {error}
        </div>
      )}
    </AuthCard>
  )
}
