import { useMutation, useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'

import { getCategories } from '../../lib/question-pool'
import { createQuiz } from '../../lib/quiz'
import type { FormEvent } from 'react'

import type { Quiz } from '../../lib/quiz'

interface Props {
  username: string
  onStarted: (quiz: Quiz) => void
}

const fieldClass =
  'mt-1 w-full rounded-lg border border-foreground/20 px-3 py-2'

export function QuizSetup({ username, onStarted }: Props) {
  const lastAttempt = useRef<{ payload: string; key: string } | null>(null)
  const [questionsCount, setQuestionsCount] = useState(10)
  const [categoryIds, setCategoryIds] = useState<Array<number>>([])

  const categories = useQuery({
    queryKey: ['pool-categories', username],
    queryFn: ({ signal }) => getCategories(signal),
    select: (data) => [...data].sort((a, b) => a.name.localeCompare(b.name)),
  })

  const start = useMutation({
    mutationFn: (quiz: {
      questionsCount: number
      categoryIds: Array<number>
    }) => {
      // Retrying the same payload reuses the key so it can't create two quizzes.
      const payload = JSON.stringify(quiz)
      if (lastAttempt.current?.payload !== payload) {
        lastAttempt.current = { payload, key: crypto.randomUUID() }
      }
      return createQuiz(quiz, lastAttempt.current.key)
    },
    onSuccess: (quiz) => {
      lastAttempt.current = null
      onStarted({
        ...quiz,
        questions: [...quiz.questions].sort((a, b) => a.id - b.id),
      })
    },
  })

  function toggleCategory(id: number) {
    setCategoryIds((ids) =>
      ids.includes(id)
        ? ids.filter((selected) => selected !== id)
        : [...ids, id].sort((a, b) => a - b),
    )
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    start.mutate({ questionsCount, categoryIds })
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-3xl font-bold">Start a quiz</h1>
      <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
        <label className="block text-sm font-semibold">
          Number of questions
          <input
            type="number"
            required
            min="1"
            max={2_147_483_647}
            step="1"
            className={fieldClass}
            value={Number.isNaN(questionsCount) ? '' : questionsCount}
            onChange={({ currentTarget }) =>
              setQuestionsCount(currentTarget.valueAsNumber)
            }
          />
        </label>
        <fieldset>
          <legend className="text-sm font-semibold">
            Categories (match any)
          </legend>
          <p className="text-sm text-foreground/70">
            Leave all unchecked to use questions from every category.
          </p>
          {categories.isPending && <p>Loading categories...</p>}
          {categories.isError && <p role="alert">Could not load categories.</p>}
          {categories.data?.length === 0 && <p>No categories yet.</p>}
          <div className="mt-2 max-h-48 space-y-1 overflow-y-auto">
            {categories.data?.map(({ id, name }) => (
              <label key={id} className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={categoryIds.includes(id)}
                  onChange={() => toggleCategory(id)}
                />
                {name}
              </label>
            ))}
          </div>
        </fieldset>
        {start.isError && <p role="alert">{start.error.message}</p>}
        <button
          type="submit"
          className="rounded-full bg-primary px-6 py-3 font-semibold text-white transition-colors hover:brightness-110 disabled:opacity-60"
          disabled={start.isPending || !(questionsCount >= 1)}
        >
          {start.isPending ? 'Starting...' : 'Start quiz'}
        </button>
      </form>
    </main>
  )
}
