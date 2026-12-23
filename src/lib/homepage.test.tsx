// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createMemoryHistory } from '@tanstack/react-router'
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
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

function emptyPoolResponse(input: RequestInfo | URL) {
  return Promise.resolve(
    Response.json(
      String(input).startsWith('/api/questions')
        ? { questions: [], nextCursor: null }
        : [],
    ),
  )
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
    vi.useRealTimers()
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

  it.each(['/home', '/quiz', '/pool'])(
    'redirects guests from %s to the public landing page',
    async (path) => {
      fetchMock.mockResolvedValue(new Response(null, { status: 401 }))
      const router = renderAt(path)

      await screen.findByRole('heading', { name: /Learn it today/ })
      expect(router.state.location.pathname).toBe('/')
      expect(fetchMock).not.toHaveBeenCalledWith(
        '/api/categories',
        expect.anything(),
      )
      expect(screen.queryByRole('link', { name: 'Start Quiz' })).toBeNull()
    },
  )

  it('shows the account name and the quiz setup form when opening /quiz signed in', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ username: 'learner' }))
      .mockResolvedValueOnce(Response.json([{ id: 1, name: 'Biology' }]))

    const router = renderAt('/quiz')

    await screen.findByRole('heading', { name: 'Start a quiz' })
    await screen.findByLabelText('Biology')
    expect(router.state.location.pathname).toBe('/quiz')
    expect(
      screen.getByRole('link', { name: 'learner' }).getAttribute('href'),
    ).toBe('/settings')
  })

  it('runs a quiz from setup to the report', async () => {
    const quiz = {
      id: 7,
      createdAt: '2026-01-01T00:00:00',
      questions: [
        {
          id: 1,
          question: 'Pick the fruit',
          categories: [1],
          createdAt: '2026-01-01T00:00:00',
          choices: [
            { id: 1, choice: 'Apple', isCorrect: true },
            { id: 2, choice: 'Rock', isCorrect: false },
          ],
        },
        {
          id: 2,
          question: 'Pick the primes',
          categories: [1],
          createdAt: '2026-01-01T00:00:00',
          choices: [
            { id: 1, choice: 'Two', isCorrect: true },
            { id: 2, choice: 'Three', isCorrect: true },
            { id: 3, choice: 'Four', isCorrect: false },
          ],
        },
      ],
    }
    const report = {
      quizId: 7,
      correctCount: 1,
      totalCount: 2,
      percentage: 50,
      questions: [
        {
          questionId: 1,
          question: 'Pick the fruit',
          isCorrect: true,
          choices: [
            { id: 1, choice: 'Apple', isCorrect: true, selected: true },
            { id: 2, choice: 'Rock', isCorrect: false, selected: false },
          ],
        },
        {
          questionId: 2,
          question: 'Pick the primes',
          isCorrect: false,
          choices: [
            { id: 1, choice: 'Two', isCorrect: true, selected: true },
            { id: 2, choice: 'Three', isCorrect: true, selected: false },
            { id: 3, choice: 'Four', isCorrect: false, selected: false },
          ],
        },
      ],
    }
    fetchMock.mockImplementation((input) => {
      const url = String(input)
      if (url === '/api/me') {
        return Promise.resolve(Response.json({ username: 'learner' }))
      }
      if (url === '/api/categories') {
        return Promise.resolve(Response.json([{ id: 1, name: 'Biology' }]))
      }
      if (url === '/api/quiz/new') return Promise.resolve(Response.json(quiz))
      return Promise.resolve(Response.json(report))
    })

    renderAt('/quiz')
    fireEvent.change(await screen.findByLabelText('Number of questions'), {
      target: { value: '2' },
    })
    fireEvent.click(await screen.findByLabelText('Biology'))
    fireEvent.click(screen.getByRole('button', { name: 'Start quiz' }))

    await screen.findByText('Select one answer')
    const newQuizCall = fetchMock.mock.calls.find(
      ([input]) => String(input) === '/api/quiz/new',
    )
    expect(JSON.parse(String(newQuizCall?.[1]?.body))).toEqual({
      questionsCount: 2,
      categoryIds: [1],
      questionsPickingStrategy: 'RANDOM',
    })
    const submit = screen.getByRole('button', { name: 'Submit quiz' })
    expect((submit as HTMLButtonElement).disabled).toBe(true)

    fireEvent.click(screen.getByLabelText('Apple'))
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    await screen.findByText('Select all that apply')
    fireEvent.click(screen.getByLabelText('Two'))
    expect((submit as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(submit)

    await screen.findByRole('heading', { name: 'Quiz report' })
    expect(screen.getByRole('status').textContent).toBe('Score: 1 / 2 (50%)')
    expect(screen.getAllByText('Correct answer')).toHaveLength(3)
    const submitCall = fetchMock.mock.calls.find(
      ([input]) => String(input) === '/api/quiz/submit',
    )
    expect(JSON.parse(String(submitCall?.[1]?.body))).toEqual({
      quizId: 7,
      attempts: [
        { questionId: 1, choiceId: 1 },
        { questionId: 2, choiceId: 1 },
      ],
    })
  })

  it('shows the account name and study links on a direct authenticated visit', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ username: 'learner' }))
      .mockImplementation(emptyPoolResponse)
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

  it('debounces pool searches and sends the full substring', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ username: 'learner' }))
      .mockImplementation(emptyPoolResponse)

    renderAt('/pool')
    await screen.findByText('No questions in your pool yet.')
    const search = screen.getByRole('searchbox')
    const initialRequestCount = fetchMock.mock.calls.length
    vi.useFakeTimers()

    fireEvent.change(search, { target: { value: '50' } })
    await act(() => vi.advanceTimersByTimeAsync(200))
    fireEvent.change(search, { target: { value: '50%_vol' } })
    await act(() => vi.advanceTimersByTimeAsync(599))
    expect(fetchMock).toHaveBeenCalledTimes(initialRequestCount)

    await act(() => vi.advanceTimersByTimeAsync(1))
    expect(fetchMock).toHaveBeenCalledTimes(initialRequestCount + 1)
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/questions?direction=DESC&q=50%25_vol',
      expect.objectContaining({ credentials: 'include' }),
    )
  })

  it('combines the pool filters with the selected creation date order', async () => {
    fetchMock.mockImplementation((input) => {
      const { pathname, searchParams } = new URL(
        String(input),
        'http://localhost',
      )
      if (pathname === '/api/me') {
        return Promise.resolve(Response.json({ username: 'learner' }))
      }
      if (pathname === '/api/categories') {
        return Promise.resolve(
          Response.json([
            { id: 3, name: 'History' },
            { id: 7, name: 'Science' },
          ]),
        )
      }
      const hasFilters =
        searchParams.get('choiceCount') === '2' &&
        searchParams.getAll('categoryIds').join(',') === '3,7'
      return Promise.resolve(
        Response.json({
          questions:
            hasFilters && searchParams.get('direction') === 'ASC'
              ? [
                  {
                    id: 1,
                    question: 'First question',
                    choices: [
                      { id: 1, choice: 'Oldest choice' },
                      { id: 2, choice: 'Newest choice' },
                    ],
                    categories: [3],
                    createdAt: '2026-01-01T12:00:00',
                  },
                ]
              : [],
          nextCursor: null,
        }),
      )
    })

    renderAt('/pool')
    const history = await screen.findByRole('checkbox', { name: 'History' })
    fireEvent.click(history)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Science' }))
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Number of choices' }),
      {
        target: { value: '2' },
      },
    )
    await screen.findByText('No questions match your search or filters.')
    fireEvent.change(
      screen.getByRole('combobox', { name: 'Sort by creation date' }),
      {
        target: { value: 'ASC' },
      },
    )

    await screen.findByRole('heading', { name: 'First question' })
    expect(screen.getByText('Oldest choice')).toBeTruthy()
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/questions?direction=ASC&choiceCount=2&categoryIds=3&categoryIds=7',
      expect.objectContaining({ credentials: 'include' }),
    )
  })

  it('fetches the next pool page near the bottom and resets on a sort change', async () => {
    const observe = vi.fn()
    let reachBottom: (() => void) | undefined
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(
          notify: (entries: Array<{ isIntersecting: boolean }>) => void,
        ) {
          reachBottom = () => notify([{ isIntersecting: true }])
        }

        observe = observe
        disconnect = vi.fn()
      },
    )

    function page(id: number, question: string, nextCursor: string | null) {
      return Response.json({
        questions: [
          {
            id,
            question,
            choices: [],
            categories: [],
            createdAt: '2026-01-01',
          },
        ],
        nextCursor,
      })
    }

    const requests: Array<string> = []
    let nextAttempts = 0
    fetchMock.mockImplementation((input) => {
      const { pathname, search, searchParams } = new URL(
        String(input),
        'http://localhost',
      )
      if (pathname === '/api/me') {
        return Promise.resolve(Response.json({ username: 'learner' }))
      }
      if (pathname === '/api/categories') {
        return Promise.resolve(Response.json([]))
      }
      requests.push(search)
      if (searchParams.get('direction') === 'ASC') {
        return Promise.resolve(page(1, 'Oldest question', null))
      }
      if (searchParams.get('cursor') === 'next-page') {
        if (++nextAttempts === 1) {
          return Promise.resolve(new Response(null, { status: 503 }))
        }
        return Promise.resolve(page(2, 'Second question', null))
      }
      return Promise.resolve(page(3, 'First question', 'next-page'))
    })

    renderAt('/pool')
    await screen.findByRole('heading', { name: 'First question' })
    const loadMore = screen.getByRole('button', { name: 'Load more questions' })
    expect(observe).toHaveBeenCalledWith(loadMore)
    expect(requests).toEqual(['?direction=DESC'])

    act(() => reachBottom?.())
    await screen.findByText('Could not load more questions.')
    expect(screen.getByRole('heading', { name: 'First question' })).toBeTruthy()
    expect(requests).toEqual([
      '?direction=DESC',
      '?direction=DESC&cursor=next-page',
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Load more questions' }))

    await screen.findByRole('heading', { name: 'Second question' })
    expect(screen.getByRole('heading', { name: 'First question' })).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: 'Load more questions' }),
    ).toBeNull()
    expect(requests.at(-1)).toBe('?direction=DESC&cursor=next-page')

    fireEvent.change(
      screen.getByRole('combobox', { name: 'Sort by creation date' }),
      {
        target: { value: 'ASC' },
      },
    )
    await screen.findByRole('heading', { name: 'Oldest question' })
    expect(
      screen.queryByRole('heading', { name: 'Second question' }),
    ).toBeNull()
    expect(requests.at(-1)).toBe('?direction=ASC')
  })

  it('submits a new question with its choices and AI generated choice count', async () => {
    let created = false
    let postBody: unknown
    let idempotencyKey: string | undefined
    fetchMock.mockImplementation((input, init) => {
      const { pathname } = new URL(String(input), 'http://localhost')
      if (pathname === '/api/me') {
        return Promise.resolve(Response.json({ username: 'learner' }))
      }
      if (pathname === '/api/categories') {
        return Promise.resolve(Response.json([{ id: 3, name: 'History' }]))
      }
      if (init?.method === 'POST') {
        created = true
        postBody = JSON.parse(String(init.body))
        idempotencyKey = new Headers(init.headers).get('Idempotency-Key') ?? ''
        return Promise.resolve(Response.json({ id: 9 }))
      }
      return Promise.resolve(
        Response.json({
          questions: created
            ? [
                {
                  id: 9,
                  question: 'Who was first?',
                  choices: [{ id: 1, choice: 'Washington' }],
                  categories: [3],
                  createdAt: '2026-01-01T12:00:00',
                  aiGeneratedChoicesCount: 1,
                },
              ]
            : [],
          nextCursor: null,
        }),
      )
    })

    renderAt('/pool')
    await screen.findByText('No questions in your pool yet.')
    fireEvent.click(screen.getByRole('button', { name: 'Add question' }))
    const form = await screen.findByRole('form', { name: 'New question' })

    fireEvent.click(screen.getByRole('button', { name: 'Submit question' }))
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Enter the question.',
    )

    fireEvent.change(screen.getByRole('textbox', { name: 'Question' }), {
      target: { value: 'Who was first?' },
    })
    fireEvent.click(within(form).getByRole('checkbox', { name: 'History' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Choice 1' }), {
      target: { value: 'Washington' },
    })
    fireEvent.change(
      screen.getByRole('spinbutton', { name: /Extra AI generated choices/ }),
      { target: { value: '1' } },
    )
    fireEvent.submit(form)

    await screen.findByText(/\+1 AI generated choice when a quiz is created/)
    expect(screen.queryByRole('form', { name: 'New question' })).toBeNull()
    expect(postBody).toEqual({
      question: 'Who was first?',
      choices: [{ id: 1, choice: 'Washington', isCorrect: true }],
      categories: [3],
      aiGeneratedChoicesCount: 1,
    })
    expect(idempotencyKey).toBeTruthy()
  })

  it('edits a question in place and deletes one after confirmation', async () => {
    let questions = [
      {
        id: 9,
        question: 'Who was first?',
        choices: [
          { id: 1, choice: 'Washington', isCorrect: true },
          { id: 2, choice: 'Adams', isCorrect: false },
        ],
        categories: [3],
        createdAt: '2026-01-01T12:00:00',
        aiGeneratedChoicesCount: 1,
      },
    ]
    let putBody: unknown
    let putPath = ''
    let deletePath = ''
    fetchMock.mockImplementation((input, init) => {
      const { pathname } = new URL(String(input), 'http://localhost')
      if (pathname === '/api/me') {
        return Promise.resolve(Response.json({ username: 'learner' }))
      }
      if (pathname === '/api/categories') {
        return Promise.resolve(Response.json([{ id: 3, name: 'History' }]))
      }
      if (init?.method === 'PUT') {
        putPath = pathname
        putBody = JSON.parse(String(init.body))
        questions = [{ ...questions[0], question: 'Who was second?' }]
        return Promise.resolve(Response.json(questions[0]))
      }
      if (init?.method === 'DELETE') {
        deletePath = pathname
        questions = []
        return Promise.resolve(new Response(null, { status: 204 }))
      }
      return Promise.resolve(Response.json({ questions, nextCursor: null }))
    })
    const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValue(true)
    vi.stubGlobal('confirm', confirm)

    renderAt('/pool')
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Edit question: Who was first?',
      }),
    )
    const form = await screen.findByRole('form', { name: 'Edit question' })
    expect(screen.getByRole('textbox', { name: 'Question' }).value).toBe(
      'Who was first?',
    )
    fireEvent.change(screen.getByRole('textbox', { name: 'Question' }), {
      target: { value: 'Who was second?' },
    })
    fireEvent.click(
      within(form).getByRole('button', { name: 'Remove choice 2' }),
    )
    fireEvent.submit(form)

    await screen.findByRole('heading', { name: 'Who was second?' })
    expect(screen.queryByRole('form', { name: 'Edit question' })).toBeNull()
    expect(putPath).toBe('/api/questions/9')
    expect(putBody).toEqual({
      question: 'Who was second?',
      choices: [{ id: 1, choice: 'Washington', isCorrect: true }],
      categories: [3],
      aiGeneratedChoicesCount: 1,
    })

    const bin = screen.getByRole('button', {
      name: 'Delete question: Who was second?',
    })
    fireEvent.click(bin)
    expect(deletePath).toBe('')
    fireEvent.click(bin)
    await screen.findByText('No questions in your pool yet.')
    expect(deletePath).toBe('/api/questions/9')
  })
})
