import { createFileRoute, redirect } from '@tanstack/react-router'

import { getCurrentUser } from '../lib/auth'

export const Route = createFileRoute('/_authenticated')({
  // Check cookies in the browser after returning from GitHub.
  ssr: false,
  beforeLoad: async ({ abortController }) => {
    const user = await getCurrentUser(abortController.signal)
    if (!user) {
      throw redirect({ to: '/', replace: true })
    }
    return { user }
  },
})
