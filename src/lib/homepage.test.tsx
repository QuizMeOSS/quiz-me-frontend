// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createMemoryHistory } from '@tanstack/react-router'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getRouter } from '../router'

vi.mock('../routes/__root', async () => {
  const { Outlet, createRootRoute } = await import('@tanstack/react-router')
  const { default: Header } = await import('../components/Header')
  return {
    Route: createRootRoute({
      component: () => (
        <>
          <Header />
          <Outlet />
        </>
      ),
    }),
  }
})

function renderAt(path: string) {
  const router = getRouter()
  router.update({ history: createMemoryHistory({ initialEntries: [path] }) })
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

async function submitLogin() {
  await screen.findByRole('heading', { name: 'Sign in to QuizMe' })
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'learner@example.com' },
  })
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: 'secret' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('homepage', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('scrollTo', vi.fn())
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('redirects successful email sign-in to the homepage', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(Response.json({ username: 'learner' }))

    const router = renderAt('/login')
    await submitLogin()

    await screen.findByRole('heading', { name: 'Ready to study?' })
    expect(router.state.location.pathname).toBe('/home')
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/me',
      expect.objectContaining({ credentials: 'include' }),
    )
  })

  it('keeps unsuccessful sign-in on the login page', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }))

    const router = renderAt('/login')
    await submitLogin()

    expect((await screen.findByRole('alert')).textContent).toContain(
      'make sure your email has been verified',
    )
    expect(router.state.location.pathname).toBe('/login')
  })

  it('redirects signed-in visitors from the landing page to /home', async () => {
    fetchMock.mockImplementation(() =>
      Promise.resolve(Response.json({ username: 'learner' })),
    )

    const router = renderAt('/')

    await screen.findByRole('heading', { name: 'Ready to study?' })
    expect(router.state.location.pathname).toBe('/home')
    expect(screen.getByRole('link', { name: 'learner' })).toBeTruthy()
  })

  it.each([401, 503])(
    'keeps the landing page available when the session API returns %i',
    async (status) => {
      fetchMock.mockResolvedValue(new Response(null, { status }))
      const router = renderAt('/')

      await screen.findByRole('heading', { name: /Learn it today/ })
      await waitFor(() =>
        expect(fetchMock).toHaveBeenCalledWith(
          '/api/me',
          expect.objectContaining({ credentials: 'include' }),
        ),
      )
      expect(router.state.location.pathname).toBe('/')
    },
  )

  it.each(['/home', '/quiz'])(
    'redirects guests from %s to the public landing page',
    async (path) => {
      fetchMock.mockResolvedValue(new Response(null, { status: 401 }))
      const router = renderAt(path)

      await screen.findByRole('heading', { name: /Learn it today/ })
      expect(router.state.location.pathname).toBe('/')
      expect(fetchMock).not.toHaveBeenCalledWith(
        'https://opentdb.com/api.php?amount=10',
      )
      expect(screen.queryByRole('link', { name: 'Start Quiz' })).toBeNull()
    },
  )

  it('shows the account name and questions when opening /quiz signed in', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ username: 'learner' }))
      .mockResolvedValueOnce(
        Response.json({
          results: [
            { question: 'What is active recall?', correct_answer: 'Retrieval' },
          ],
        }),
      )

    const router = renderAt('/quiz')

    await screen.findByText('Q: What is active recall?')
    expect(router.state.location.pathname).toBe('/quiz')
    expect(
      screen.getByRole('link', { name: 'learner' }).getAttribute('href'),
    ).toBe('/settings')
  })

  it('shows the account name and study links on a direct authenticated visit', async () => {
    fetchMock.mockImplementation(() =>
      Promise.resolve(Response.json({ username: 'learner' })),
    )
    const router = renderAt('/home')

    const account = await screen.findByRole('link', { name: 'learner' })
    expect(
      screen.getByRole('link', { name: 'Start a quiz' }).getAttribute('href'),
    ).toBe('/quiz')
    const pool = screen.getByRole('link', {
      name: 'Add questions to your pool',
    })
    fireEvent.click(pool)
    await screen.findByRole('heading', { name: 'Question pool' })
    expect(router.state.location.pathname).toBe('/pool')

    fireEvent.click(account)
    await screen.findByRole('heading', { name: 'Settings' })
    expect(router.state.location.pathname).toBe('/settings')
  })
})
