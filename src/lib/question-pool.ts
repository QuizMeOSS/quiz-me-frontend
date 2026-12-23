import { authUrl } from './auth'

export interface Category {
  id: number
  name: string
}

export interface Question {
  id: number
  question: string
  choices: Array<{ id: number; choice: string; isCorrect?: boolean }>
  categories: Array<number>
  createdAt: string
  aiGeneratedChoicesCount?: number
}

export interface NewQuestion {
  question: string
  choices: Array<{ id: number; choice: string; isCorrect: boolean }>
  categories: Array<number>
  aiGeneratedChoicesCount: number
}

export const maxAiGeneratedChoices = 10

interface QuestionSearchPage {
  questions: Array<Question>
  nextCursor: string | null
}

export interface QuestionSearch {
  query: string
  choiceCount: number | undefined
  categoryIds: Array<number>
  direction: 'ASC' | 'DESC'
}

async function getJson<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(authUrl(path), {
    credentials: 'include',
    signal,
  })
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}.`)
  }
  return response.json()
}

export function getCategories(signal: AbortSignal) {
  return getJson<Array<Category>>('/api/categories', signal)
}

async function throwRequestError(response: Response): Promise<never> {
  const error: unknown = await response.json().catch(() => null)
  const message =
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message.trim()
      ? error.message
      : `Request failed with status ${response.status}.`
  throw new Error(message)
}

export async function sendJson<T>(
  method: 'POST' | 'PUT',
  path: string,
  body: unknown,
  headers: Record<string, string> = {},
) {
  const response = await fetch(authUrl(path), {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
  if (!response.ok) return throwRequestError(response)
  return (await response.json()) as T
}

function postJson<T>(path: string, body: unknown, idempotencyKey: string) {
  return sendJson<T>('POST', path, body, { 'Idempotency-Key': idempotencyKey })
}

export function createCategory(name: string) {
  return postJson<Category>('/api/categories', { name }, crypto.randomUUID())
}

export function createQuestion(question: NewQuestion, idempotencyKey: string) {
  return postJson<Question>('/api/questions', question, idempotencyKey)
}

export function updateQuestion(id: number, question: NewQuestion) {
  return sendJson<Question>('PUT', `/api/questions/${id}`, question)
}

export async function deleteQuestion(id: number) {
  const response = await fetch(authUrl(`/api/questions/${id}`), {
    method: 'DELETE',
    credentials: 'include',
  })
  if (!response.ok) return throwRequestError(response)
}

export function searchQuestions(
  search: QuestionSearch,
  cursor: string | null,
  signal: AbortSignal,
) {
  const params = new URLSearchParams({ direction: search.direction })
  if (search.query) params.set('q', search.query)
  if (search.choiceCount !== undefined) {
    params.set('choiceCount', String(search.choiceCount))
  }
  for (const id of search.categoryIds) params.append('categoryIds', String(id))
  if (cursor !== null) params.set('cursor', cursor)

  return getJson<QuestionSearchPage>(`/api/questions?${params}`, signal)
}
