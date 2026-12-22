import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'

import { NewQuestionForm } from '../components/pool/NewQuestionForm'
import { getCategories, searchQuestions } from '../lib/question-pool'
import type { QuestionSearch } from '../lib/question-pool'

export const Route = createFileRoute('/_authenticated/pool')({
  component: QuestionPool,
})

const fieldClass =
  'mt-1 w-full rounded-lg border border-foreground/20 px-3 py-2'

function QuestionPool() {
  const { user } = Route.useRouteContext()
  const [searchText, setSearchText] = useState('')
  const [query, setQuery] = useState('')
  const [choiceCount, setChoiceCount] = useState<number>()
  const [categoryIds, setCategoryIds] = useState<Array<number>>([])
  const [direction, setDirection] =
    useState<QuestionSearch['direction']>('DESC')
  const [isAdding, setIsAdding] = useState(false)
  const loadMoreRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(searchText), 600)
    return () => window.clearTimeout(timer)
  }, [searchText])

  const categories = useQuery({
    queryKey: ['pool-categories', user.username],
    queryFn: ({ signal }) => getCategories(signal),
    select: (data) => [...data].sort((a, b) => a.name.localeCompare(b.name)),
  })
  const search = { query, choiceCount, categoryIds, direction }
  const questions = useInfiniteQuery({
    queryKey: ['pool-questions', user.username, search],
    queryFn: ({ pageParam, signal }) =>
      searchQuestions(search, pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
    gcTime: 0,
    refetchOnWindowFocus: false,
  })
  const { fetchNextPage, hasNextPage, isFetching, isFetchNextPageError } =
    questions
  const isDebouncing = query !== searchText
  const items = questions.data?.pages.flatMap((page) => page.questions) ?? []
  const categoryNames = new Map(
    categories.data?.map(({ id, name }) => [id, name]),
  )

  useEffect(() => {
    const target = loadMoreRef.current
    if (
      !target ||
      !hasNextPage ||
      isFetching ||
      isFetchNextPageError ||
      isDebouncing ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void fetchNextPage({ cancelRefetch: false })
        }
      },
      { rootMargin: '0px 0px 300px 0px' },
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [
    fetchNextPage,
    hasNextPage,
    isFetching,
    isFetchNextPageError,
    isDebouncing,
  ])

  function toggleCategory(id: number) {
    setCategoryIds((ids) =>
      ids.includes(id)
        ? ids.filter((selected) => selected !== id)
        : [...ids, id].sort((a, b) => a - b),
    )
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Question pool</h1>
        {!isAdding && (
          <button
            type="button"
            className="rounded-full bg-primary px-6 py-3 font-semibold text-white transition-colors hover:brightness-110"
            onClick={() => setIsAdding(true)}
          >
            Add question
          </button>
        )}
      </div>
      {isAdding && (
        <NewQuestionForm
          username={user.username}
          categories={categories.data ?? []}
          onSubmitted={() => setIsAdding(false)}
          onCancel={() => setIsAdding(false)}
        />
      )}
      <div className="mt-6 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm font-semibold">
          Search questions and choices
          <input
            type="search"
            className={fieldClass}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </label>
        <label className="text-sm font-semibold">
          Number of choices
          <input
            type="number"
            min="0"
            max={2_147_483_647}
            step="1"
            placeholder="Any"
            className={fieldClass}
            value={choiceCount ?? ''}
            onChange={({ currentTarget }) => {
              if (currentTarget.validity.valid) {
                setChoiceCount(
                  currentTarget.value === ''
                    ? undefined
                    : currentTarget.valueAsNumber,
                )
              }
            }}
          />
        </label>
        <fieldset className="min-w-0">
          <legend className="text-sm font-semibold">
            Categories (match any)
          </legend>
          {categories.isPending && <p>Loading categories...</p>}
          {categories.isError && <p role="alert">Could not load categories.</p>}
          {categories.data?.length === 0 && <p>No categories yet.</p>}
          <div className="mt-1 max-h-32 space-y-1 overflow-y-auto">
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
        <label className="text-sm font-semibold">
          Sort by creation date
          <select
            className={fieldClass}
            value={direction}
            onChange={(event) =>
              setDirection(event.target.value === 'ASC' ? 'ASC' : 'DESC')
            }
          >
            <option value="DESC">Newest first</option>
            <option value="ASC">Oldest first</option>
          </select>
        </label>
      </div>
      <section className="mt-8" aria-label="Question results">
        {questions.isPending || isDebouncing ? (
          <p role="status">Loading questions...</p>
        ) : questions.isError && !questions.data ? (
          <p role="alert">Could not load questions.</p>
        ) : items.length === 0 && !hasNextPage ? (
          <p role="status">
            {query || choiceCount !== undefined || categoryIds.length > 0
              ? 'No questions match your search or filters.'
              : 'No questions in your pool yet.'}
          </p>
        ) : (
          <ul className="space-y-4">
            {items.map((question) => (
              <li
                key={question.id}
                className="rounded-lg border border-foreground/15 p-4"
              >
                <h2 className="text-lg font-semibold">{question.question}</h2>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {[...question.choices]
                    .sort((a, b) => a.id - b.id)
                    .map((choice) => (
                      <li key={choice.id}>{choice.choice}</li>
                    ))}
                </ul>
                {!!question.aiGeneratedChoicesCount && (
                  <p className="mt-2 text-sm italic text-foreground/70">
                    +{question.aiGeneratedChoicesCount} AI generated{' '}
                    {question.aiGeneratedChoicesCount === 1
                      ? 'choice'
                      : 'choices'}{' '}
                    when a quiz is created
                  </p>
                )}
                <p className="mt-3 flex flex-wrap gap-x-3 text-sm text-foreground/70">
                  <time dateTime={question.createdAt}>
                    {new Date(question.createdAt).toLocaleDateString()}
                  </time>
                  {question.categories.map((id) => {
                    const name = categoryNames.get(id)
                    return name && <span key={id}>{name}</span>
                  })}
                </p>
              </li>
            ))}
          </ul>
        )}
        {hasNextPage && !isDebouncing && (
          <div className="mt-4">
            {isFetchNextPageError && (
              <p role="alert">Could not load more questions.</p>
            )}
            <button
              ref={loadMoreRef}
              type="button"
              className="rounded-lg border border-foreground/20 px-4 py-2 disabled:opacity-60"
              disabled={isFetching}
              onClick={() => void fetchNextPage({ cancelRefetch: false })}
            >
              {questions.isFetchingNextPage
                ? 'Loading more questions...'
                : 'Load more questions'}
            </button>
          </div>
        )}
      </section>
    </main>
  )
}
