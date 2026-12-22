import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { deleteQuestion } from '../../lib/question-pool'
import { QuestionForm } from './QuestionForm'
import type { Category, Question } from '../../lib/question-pool'

interface Props {
  username: string
  question: Question
  categories: Array<Category>
}

const iconButtonClass =
  'rounded-lg border border-foreground/20 p-2 disabled:opacity-60'

export function QuestionListItem({ username, question, categories }: Props) {
  const queryClient = useQueryClient()
  const [isEditing, setIsEditing] = useState(false)
  const categoryNames = new Map(categories.map(({ id, name }) => [id, name]))

  const remove = useMutation({
    mutationFn: () => deleteQuestion(question.id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['pool-questions', username] }),
  })

  if (isEditing) {
    return (
      <li>
        <QuestionForm
          username={username}
          categories={categories}
          question={question}
          onSubmitted={() => setIsEditing(false)}
          onCancel={() => setIsEditing(false)}
        />
      </li>
    )
  }

  return (
    <li className="flex items-start justify-between gap-4 rounded-lg border border-foreground/15 p-4">
      <div className="min-w-0">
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
            {question.aiGeneratedChoicesCount === 1 ? 'choice' : 'choices'} when
            a quiz is created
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
        {remove.isError && <p role="alert">{remove.error.message}</p>}
      </div>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          className={iconButtonClass}
          aria-label={`Edit question: ${question.question}`}
          disabled={remove.isPending}
          onClick={() => setIsEditing(true)}
        >
          <Pencil aria-hidden size={18} />
        </button>
        <button
          type="button"
          className={iconButtonClass}
          aria-label={`Delete question: ${question.question}`}
          disabled={remove.isPending}
          onClick={() => {
            if (window.confirm('Delete this question?')) remove.mutate()
          }}
        >
          <Trash2 aria-hidden size={18} />
        </button>
      </div>
    </li>
  )
}
