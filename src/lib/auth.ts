export interface Credentials {
  email: string
  password: string
}

export interface RegistrationDetails extends Credentials {
  username: string
}

export interface CurrentUser {
  username: string
}

type AuthRequestBody = Credentials | RegistrationDetails | { token: string }

export class AuthRequestError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'AuthRequestError'
    this.status = status
  }
}

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')
const oauthBaseUrl = (import.meta.env.VITE_OAUTH_BASE_URL ?? '').replace(
  /\/+$/,
  '',
)

export function authUrl(path: string) {
  return `${apiBaseUrl}${path}`
}

export function oauthUrl(path: string) {
  return `${oauthBaseUrl}${path}`
}

async function postJson(path: string, body: AuthRequestBody) {
  const response = await fetch(authUrl(path), {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (response.ok) {
    return
  }

  const responseBody: unknown = await response.json().catch(() => null)
  const message =
    isApiErrorResponse(responseBody) && responseBody.message.trim()
      ? responseBody.message
      : `The request failed with status ${response.status}.`

  throw new AuthRequestError(message, response.status)
}

function isApiErrorResponse(value: unknown): value is { message: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  )
}

export function login(credentials: Credentials) {
  return postJson('/api/login', credentials)
}

export async function getCurrentUser(
  signal: AbortSignal,
): Promise<CurrentUser | null> {
  const response = await fetch(authUrl('/api/me'), {
    credentials: 'include',
    signal,
  })

  if (response.status === 401) {
    return null
  }
  if (!response.ok) {
    throw new AuthRequestError('Could not load your account.', response.status)
  }

  return response.json()
}

export function register(details: RegistrationDetails) {
  return postJson('/api/register', details)
}

export function verifyEmail(token: string) {
  return postJson('/api/verify-email', { token })
}
