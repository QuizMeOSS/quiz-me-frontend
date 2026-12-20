import { Link, createFileRoute } from '@tanstack/react-router'
import {
  ArrowRight,
  BookOpenCheck,
  BrainCircuit,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { useEffect } from 'react'

import { getCurrentUser } from '../lib/auth'

export const Route = createFileRoute('/')({ component: App })

const studySteps = [
  {
    icon: BookOpenCheck,
    title: 'Build your question pool',
    description:
      'Collect questions around the topics you want to understand and remember.',
  },
  {
    icon: BrainCircuit,
    title: 'Practice active recall',
    description:
      'Take a quiz that draws from your pool and challenge yourself to remember.',
  },
  {
    icon: RotateCcw,
    title: 'Make learning stick',
    description:
      'Return to what you studied and strengthen your memory through practice.',
  },
]

function App() {
  const navigate = Route.useNavigate()

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    async function redirectSignedInUser() {
      // Keep the public landing page available if the session check fails.
      const user = await getCurrentUser(signal).catch(() => null)
      if (user && !signal.aborted) {
        await navigate({ to: '/home', replace: true })
      }
    }

    void redirectSignedInUser()
    return () => controller.abort()
  }, [navigate])

  return (
    <main>
      <section className="relative isolate overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 -top-36 -z-10 h-[28rem] w-[28rem] rounded-full bg-primary/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-48 -left-40 -z-10 h-[28rem] w-[28rem] rounded-full bg-emerald-500/10 blur-3xl"
        />

        <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 py-16 md:grid-cols-[1.05fr_0.95fr] md:gap-16 md:py-24">
          <div>
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-foreground/10 bg-background-secondary/70 px-4 py-2 text-sm">
              <Sparkles size={16} className="text-primary" aria-hidden="true" />
              A better way to remember what you learn
            </p>
            <h1 className="max-w-2xl text-5xl font-extrabold leading-[1.08] tracking-tight sm:text-6xl">
              Learn it today.
              <span className="mt-2 block text-primary">
                Remember it later.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-foreground/70">
              QuizMe turns your questions into focused quizzes, helping you
              practice recalling what you studied before it slips away.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-white transition-transform hover:-translate-y-0.5"
              >
                Create your question pool
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link
                to="/login"
                className="rounded-full border border-foreground/15 px-6 py-3 font-semibold transition-colors hover:bg-background-secondary"
              >
                Sign in
              </Link>
            </div>
            <p className="mt-5 text-sm text-foreground/60">
              Your topics. Your questions. Your pace.
            </p>
          </div>

          <div className="mx-auto w-full max-w-lg">
            <div className="rounded-3xl border border-foreground/10 bg-background-secondary/75 p-5 shadow-2xl backdrop-blur sm:p-7">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">Study session preview</p>
                  <p className="mt-1 text-xs text-foreground/60">
                    Biology · Cell structure
                  </p>
                </div>
                <span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
                  QUESTION 01
                </span>
              </div>

              <div className="mt-7 rounded-2xl border border-foreground/10 bg-background p-6 sm:p-7">
                <p className="text-sm font-medium text-primary">
                  Think it through
                </p>
                <h2 className="mt-4 text-2xl font-bold leading-snug">
                  What is the role of a cell membrane?
                </h2>
                <p className="mt-4 text-sm leading-6 text-foreground/65">
                  Take a moment to recall the answer before you check your
                  notes.
                </p>
                <div className="mt-7 flex items-center gap-3 border-t border-foreground/10 pt-5">
                  <span className="grid size-10 place-items-center rounded-full bg-primary/10">
                    <BrainCircuit
                      size={19}
                      className="text-primary"
                      aria-hidden="true"
                    />
                  </span>
                  <p className="text-sm font-medium">
                    Active recall, one question at a time
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between px-1 text-xs text-foreground/60">
                <span>Question pool practice</span>
                <span>Sample session</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-foreground/10 bg-background-secondary/25">
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-primary">
              How QuizMe works
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              A simple loop for lasting learning.
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {studySteps.map((step, index) => {
              const Icon = step.icon

              return (
                <article
                  key={step.title}
                  className="rounded-2xl border border-foreground/10 bg-background-secondary/65 p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid size-11 place-items-center rounded-xl bg-primary/10">
                      <Icon
                        size={22}
                        className="text-primary"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="text-sm font-semibold text-foreground/45">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-6 text-lg font-bold">{step.title}</h3>
                  <p className="mt-2 leading-7 text-foreground/65">
                    {step.description}
                  </p>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16 md:py-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-primary/10 p-8 sm:p-10 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-semibold text-primary">
              Make your next study session count
            </p>
            <h2 className="mt-2 max-w-xl text-3xl font-bold tracking-tight">
              Start building a question pool that works for you.
            </h2>
          </div>
          <Link
            to="/register"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-white transition-transform hover:-translate-y-0.5"
          >
            Get started
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  )
}
