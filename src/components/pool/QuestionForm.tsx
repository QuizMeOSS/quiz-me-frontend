import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import {
  createCategory,
  createQuestion,
  maxAiGeneratedChoices,
  updateQuestion,
} from '../../lib/question-pool'
import type { FormEvent } from 'react'

import type { Category, NewQuestion, Question } from '../../lib/question-pool'

interface ChoiceDraft {
  key: number
  text: string
  isCorrect: boolean
}

interface Props {
  username: string
  categories: Array<Category>
  // When set, the form edits this question instead of creating a new one
  question?: Question
  onSubmitted: () => void
  onCancel: () => void
}

const fieldClass =
  'mt-1 w-full rounded-lg border border-foreground/20 px-3 py-2'
const buttonClass =
  'rounded-lg border border-foreground/20 px-4 py-2 disabled:opacity-60'

function initialChoices(existing?: Question): Array<ChoiceDraft> {
  if (!existing) {
    return [
      { key: 0, text: '', isCorrect: true },
      { key: 1, text: '', isCorrect: false },
    ]
  }
  return [...existing.choices]
    .sort((a, b) => a.id - b.id)
    .map(({ choice, isCorrect }, index) => ({
      key: index,
      text: choice,
      isCorrect: !!isCorrect,
    }))
}

export function QuestionForm({
  username,
  categories,
  question: existing,
  onSubmitted,
  onCancel,
}: Props) {
  const queryClient = useQueryClient()
  const nextChoiceKey = useRef(existing ? existing.choices.length : 2)
  const lastAttempt = useRef<{ payload: string; key: string } | null>(null)
  const [question, setQuestion] = useState(existing?.question ?? '')
  const [categoryIds, setCategoryIds] = useState<Array<number>>(
    existing?.categories ?? [],
  )
  const [choices, setChoices] = useState<Array<ChoiceDraft>>(() =>
    initialChoices(existing),
  )
  const [aiChoices, setAiChoices] = useState(
    existing?.aiGeneratedChoicesCount ?? 0,
  )
  const [categoryName, setCategoryName] = useState('')
  const [validationError, setValidationError] = useState('')

  const submit = useMutation({
    mutationFn: (newQuestion: NewQuestion) => {
      if (existing) return updateQuestion(existing.id, newQuestion)
      // Retrying the same payload reuses the key so it can't be saved twice.
      const payload = JSON.stringify(newQuestion)
      if (lastAttempt.current?.payload !== payload) {
        lastAttempt.current = { payload, key: crypto.randomUUID() }
      }
      return createQuestion(newQuestion, lastAttempt.current.key)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['pool-questions', username],
      })
      onSubmitted()
    },
  })
  const addCategory = useMutation({
    mutationFn: createCategory,
    onSuccess: async (category) => {
      setCategoryName('')
      setCategoryIds((ids) => [...ids, category.id])
      await queryClient.invalidateQueries({
        queryKey: ['pool-categories', username],
      })
    },
  })

  function updateChoice(key: number, changes: Partial<ChoiceDraft>) {
    setChoices((current) =>
      current.map((choice) =>
        choice.key === key ? { ...choice, ...changes } : choice,
      ),
    )
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const filledChoices = choices
      .map(({ text, isCorrect }) => ({ choice: text.trim(), isCorrect }))
      .filter(({ choice }) => choice !== '')
      // The backend requires an id on each choice, but assigns its own
      .map((choice, index) => ({ id: index + 1, ...choice }))

    if (question.trim() === '') {
      setValidationError('Enter the question.')
    } else if (categoryIds.length === 0) {
      setValidationError('Select at least one category.')
    } else if (!filledChoices.some(({ isCorrect }) => isCorrect)) {
      setValidationError('Provide at least one correct choice.')
    } else {
      setValidationError('')
      submit.mutate({
        question: question.trim(),
        choices: filledChoices,
        categories: categoryIds,
        aiGeneratedChoicesCount: aiChoices,
      })
    }
  }

  const error = validationError || submit.error?.message
  const title = existing ? 'Edit question' : 'New question'

  return (
    <form
      aria-label={title}
      className="mt-6 space-y-4 rounded-lg border border-foreground/15 p-4"
      onSubmit={onSubmit}
    >
      <h2 className="text-xl font-semibold">{title}</h2>
      <label className="block text-sm font-semibold">
        Question
        <textarea
          className={fieldClass}
          rows={2}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
        />
      </label>

      <fieldset>
        <legend className="text-sm font-semibold">Categories</legend>
        {categories.length === 0 && <p>No categories yet. Add one below.</p>}
        <div className="mt-1 max-h-32 space-y-1 overflow-y-auto">
          {categories.map(({ id, name }) => (
            <label key={id} className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={categoryIds.includes(id)}
                onChange={() =>
                  setCategoryIds((ids) =>
                    ids.includes(id)
                      ? ids.filter((selected) => selected !== id)
                      : [...ids, id],
                  )
                }
              />
              {name}
            </label>
          ))}
        </div>
        <div className="mt-2 flex items-end gap-2">
          <label className="text-sm font-semibold">
            New category name
            <input
              type="text"
              maxLength={50}
              className={fieldClass}
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
            />
          </label>
          <button
            type="button"
            className={buttonClass}
            disabled={categoryName.trim() === '' || addCategory.isPending}
            onClick={() => addCategory.mutate(categoryName.trim())}
          >
            Add category
          </button>
        </div>
        {addCategory.isError && <p role="alert">{addCategory.error.message}</p>}
      </fieldset>

      <fieldset>
        <legend className="text-sm font-semibold">Choices</legend>
        <div className="space-y-2">
          {choices.map((choice, index) => (
            <div key={choice.key} className="flex items-center gap-2">
              <input
                type="text"
                aria-label={`Choice ${index + 1}`}
                className="w-full rounded-lg border border-foreground/20 px-3 py-2"
                value={choice.text}
                onChange={(event) =>
                  updateChoice(choice.key, { text: event.target.value })
                }
              />
              <label className="flex items-center gap-1 text-sm whitespace-nowrap">
                <input
                  type="checkbox"
                  aria-label={`Choice ${index + 1} is correct`}
                  checked={choice.isCorrect}
                  onChange={(event) =>
                    updateChoice(choice.key, {
                      isCorrect: event.target.checked,
                    })
                  }
                />
                Correct
              </label>
              <button
                type="button"
                className={buttonClass}
                aria-label={`Remove choice ${index + 1}`}
                disabled={choices.length === 1}
                onClick={() =>
                  setChoices((current) =>
                    current.filter(({ key }) => key !== choice.key),
                  )
                }
              >
                Remove
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          className={`${buttonClass} mt-2`}
          onClick={() =>
            setChoices((current) => [
              ...current,
              { key: nextChoiceKey.current++, text: '', isCorrect: false },
            ])
          }
        >
          Add choice
        </button>
      </fieldset>

      <label className="block text-sm font-semibold">
        Extra AI generated choices
        <input
          type="number"
          min="0"
          max={maxAiGeneratedChoices}
          step="1"
          className={fieldClass}
          value={aiChoices}
          onChange={({ currentTarget }) => {
            if (currentTarget.validity.valid) {
              setAiChoices(
                currentTarget.value === '' ? 0 : currentTarget.valueAsNumber,
              )
            }
          }}
        />
        <span className="font-normal text-foreground/70">
          They are generated when a quiz is created.
        </span>
      </label>

      {error && <p role="alert">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          className="rounded-lg bg-primary px-4 py-2 font-semibold text-white disabled:opacity-60"
          disabled={submit.isPending}
        >
          {submit.isPending
            ? existing
              ? 'Saving...'
              : 'Submitting...'
            : existing
              ? 'Save changes'
              : 'Submit question'}
        </button>
        <button type="button" className={buttonClass} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
