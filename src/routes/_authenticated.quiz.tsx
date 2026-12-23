import { useMutation } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { QuizQuestionView } from '../components/quiz/QuizQuestionView'
import { QuizReport } from '../components/quiz/QuizReport'
import { QuizSetup } from '../components/quiz/QuizSetup'
import { isAnswered, submitQuiz } from '../lib/quiz'
import type { Quiz, QuizAnswers, QuizReport as Report } from '../lib/quiz'

export const Route = createFileRoute('/_authenticated/quiz')({
  component: QuizPage,
})

const navButtonClass =
  'rounded-lg border border-foreground/20 px-4 py-2 disabled:opacity-60'

function QuizPage() {
  const { user } = Route.useRouteContext()
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [report, setReport] = useState<Report | null>(null)
  const [answers, setAnswers] = useState<QuizAnswers>({})
  const [questionIdx, setQuestionIdx] = useState(0)

  const submit = useMutation({
    mutationFn: (current: Quiz) => submitQuiz(current.id, answers),
    onSuccess: setReport,
  })

  function restart() {
    setQuiz(null)
    setReport(null)
    setAnswers({})
    setQuestionIdx(0)
    submit.reset()
  }

  if (report) return <QuizReport report={report} onRestart={restart} />
  if (!quiz) return <QuizSetup username={user.username} onStarted={setQuiz} />

  const question = quiz.questions[questionIdx]
  const unanswered = quiz.questions.filter((q) => !isAnswered(answers, q))

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-3xl font-bold">Quiz</h1>
      <p className="mt-2 text-primary" role="status">
        Question {questionIdx + 1} / {quiz.questions.length}
      </p>
      <div className="mt-6">
        <QuizQuestionView
          key={question.id}
          question={question}
          selected={answers[question.id] ?? []}
          onChange={(choiceIds) =>
            setAnswers((prev) => ({ ...prev, [question.id]: choiceIds }))
          }
        />
      </div>
      <div className="mt-6 flex items-center justify-between gap-4">
        <button
          type="button"
          className={navButtonClass}
          disabled={questionIdx === 0}
          onClick={() => setQuestionIdx((idx) => idx - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className={navButtonClass}
          disabled={questionIdx === quiz.questions.length - 1}
          onClick={() => setQuestionIdx((idx) => idx + 1)}
        >
          Next
        </button>
      </div>
      <div className="mt-8">
        {unanswered.length > 0 && (
          <p className="mb-2 text-sm text-foreground/70">
            Answer all questions to submit ({unanswered.length} left).
          </p>
        )}
        {submit.isError && <p role="alert">{submit.error.message}</p>}
        <button
          type="button"
          className="rounded-full bg-primary px-6 py-3 font-semibold text-white transition-colors hover:brightness-110 disabled:opacity-60"
          disabled={unanswered.length > 0 || submit.isPending}
          onClick={() => submit.mutate(quiz)}
        >
          {submit.isPending ? 'Submitting...' : 'Submit quiz'}
        </button>
      </div>
    </main>
  )
}
