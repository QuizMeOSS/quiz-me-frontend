import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AuthRequestError, login, register, verifyEmail } from './auth'

describe('auth requests', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    fetchMock.mockReset()
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('posts login credentials and includes cookies', async () => {
    const credentials = { email: 'learner@example.com', password: 'secret' }

    await login(credentials)

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/login',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify(credentials),
      }),
    )
  })

  it('posts registration details to the backend', async () => {
    const details = {
      username: 'learner',
      email: 'learner@example.com',
      password: 'secret',
    }

    await register(details)

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/register',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify(details),
      }),
    )
  })

  it('submits the email verification token and preserves backend errors', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ message: 'Invalid email verification token' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    )

    await expect(verifyEmail('invalid-token')).rejects.toEqual(
      new AuthRequestError('Invalid email verification token', 400),
    )
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/verify-email',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify({ token: 'invalid-token' }),
      }),
    )
  })
})
