import { authUrl } from './auth'

interface Category {
  id: number
  name: string
}

interface Question {
  id: number
  question: string
  choices: Array<{ id: number; choice: string }>
  categories: Array<number>
  createdAt: string
}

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
