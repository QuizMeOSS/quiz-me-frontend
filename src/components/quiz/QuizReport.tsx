import type { QuizReport as Report } from '../../lib/quiz'

interface Props {
  report: Report
  onRestart: () => void
}

export function QuizReport({ report, onRestart }: Props) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-bold">Quiz report</h1>
      <p className="mt-4 text-xl font-semibold" role="status">
        Score: {report.correctCount} / {report.totalCount} (
        {Number(report.percentage.toFixed(1))}%)
      </p>
      <ol className="mt-8 space-y-6">
        {report.questions.map((question, index) => (
          <li
            key={question.questionId}
            className="rounded-2xl border border-foreground/20 p-4"
          >
            <p className="font-semibold">
              {index + 1}. {question.question}
            </p>
            <p
              className={`mt-1 text-sm font-bold ${
                question.isCorrect ? 'text-green-600' : 'text-red-500'
              }`}
            >
              {question.isCorrect ? 'Correct' : 'Incorrect'}
            </p>
            <ul className="mt-3 space-y-1">
              {question.choices.map((choice) => (
                <li
                  key={choice.id}
                  className={`flex flex-wrap items-baseline gap-2 rounded-lg px-3 py-1 ${
                    choice.isCorrect ? 'bg-green-500/15' : ''
                  }`}
                >
                  <span className="whitespace-pre-line break-words">
                    {choice.choice}
                  </span>
                  {choice.isCorrect && (
                    <span className="text-sm font-semibold text-green-600">
                      Correct answer
                    </span>
                  )}
                  {choice.selected && (
                    <span className="text-sm font-semibold text-foreground/70">
                      Your answer
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="mt-8 rounded-full bg-primary px-6 py-3 font-semibold text-white transition-colors hover:brightness-110"
        onClick={onRestart}
      >
        Start another quiz
      </button>
    </main>
  )
}
