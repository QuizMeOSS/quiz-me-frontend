import { authUrl } from './auth'

export interface Category {
  id: number
  name: string
}

interface Question {
  id: number
  question: string
  choices: Array<{ id: number; choice: string }>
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

async function postJson<T>(
  path: string,
  body: unknown,
  idempotencyKey: string,
) {
  const response = await fetch(authUrl(path), {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(body),
  })
  if (!response.ok) {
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
  return (await response.json()) as T
}

export function createCategory(name: string) {
  return postJson<Category>('/api/categories', { name }, crypto.randomUUID())
}

export function createQuestion(question: NewQuestion, idempotencyKey: string) {
  return postJson<Question>('/api/questions', question, idempotencyKey)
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
