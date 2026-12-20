import { Link, createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/home')({
  component: HomePage,
})

function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-16 md:py-24">
      <p className="text-sm font-bold uppercase tracking-widest text-primary">
        Your study space
      </p>
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">
        Ready to study?
      </h1>
      <p className="mt-4 text-lg text-foreground/70">
        Practice recalling what you learned or add questions for your next
        session.
      </p>
      <div className="mt-8 flex flex-wrap gap-4">
        <Link
          to="/quiz"
          className="rounded-full bg-primary px-6 py-3 font-semibold text-white transition-colors hover:brightness-110"
        >
          Start a quiz
        </Link>
        <Link
          to="/pool"
          className="rounded-full border border-foreground/15 px-6 py-3 font-semibold transition-colors hover:bg-background-secondary"
        >
          Add questions to your pool
        </Link>
      </div>
    </main>
  )
}
