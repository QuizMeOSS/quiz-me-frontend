import { hasMultipleCorrectChoices } from '../../lib/quiz'
import type { QuizQuestion } from '../../lib/quiz'

interface Props {
  question: QuizQuestion
  selected: Array<number>
  onChange: (choiceIds: Array<number>) => void
}

export function QuizQuestionView({ question, selected, onChange }: Props) {
  const multiple = hasMultipleCorrectChoices(question)
  const choices = [...question.choices].sort((a, b) => a.id - b.id)

  function toggle(choiceId: number) {
    if (!multiple) return onChange([choiceId])
    onChange(
      selected.includes(choiceId)
        ? selected.filter((id) => id !== choiceId)
        : [...selected, choiceId],
    )
  }

  return (
    <fieldset className="rounded-3xl p-6 shadow-2xl dark:shadow-white dark:shadow-xl/20">
      <legend className="sr-only">{question.question}</legend>
      <p className="whitespace-pre-line break-words text-xl font-semibold">
        {question.question}
      </p>
      <p className="mt-2 text-sm text-foreground/70">
        {multiple ? 'Select all that apply' : 'Select one answer'}
      </p>
      <div className="mt-4 space-y-2">
        {choices.map((choice) => (
          <label
            key={choice.id}
            className="flex cursor-pointer items-start gap-3 rounded-lg border border-foreground/20 px-3 py-2"
          >
            <input
              type={multiple ? 'checkbox' : 'radio'}
              name={`question-${question.id}`}
              className="mt-1"
              checked={selected.includes(choice.id)}
              onChange={() => toggle(choice.id)}
            />
            <span className="whitespace-pre-line break-words">
              {choice.choice}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
