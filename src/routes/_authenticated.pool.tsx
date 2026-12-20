import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/pool')({
  component: () => (
    <main className="mx-auto max-w-6xl px-6 py-16">
      <h1 className="text-3xl font-bold">Question pool</h1>
    </main>
  ),
})
