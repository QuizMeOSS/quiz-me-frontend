import { Link } from '@tanstack/react-router'
import { BrainCircuit } from 'lucide-react'
import type { ReactNode } from 'react'

interface AuthCardProps {
  eyebrow: string
  title: string
  description: string
  children: ReactNode
}

export default function AuthCard({
  eyebrow,
  title,
  description,
  children,
}: AuthCardProps) {
  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <Link to="/" className="auth-brand" aria-label="QuizMe home">
          <span className="auth-brand-mark">
            <BrainCircuit size={20} aria-hidden="true" />
          </span>
          <span>QuizMe</span>
        </Link>
        <p className="auth-eyebrow">{eyebrow}</p>
        <h2 id="auth-title" className="auth-title">
          {title}
        </h2>
        <p className="auth-description">{description}</p>
        {children}
      </section>
    </main>
  )
}
