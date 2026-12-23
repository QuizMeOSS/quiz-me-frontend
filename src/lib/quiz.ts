import { sendJson } from './question-pool'

export interface QuizChoice {
  id: number
  choice: string
  isCorrect: boolean
}

export interface QuizQuestion {
  id: number
  question: string
  choices: Array<QuizChoice>
  categories: Array<number>
  createdAt: string
}

export interface Quiz {
  id: number
  questions: Array<QuizQuestion>
  createdAt: string
}

export interface NewQuiz {
  questionsCount: number
  categoryIds: Array<number>
}

export interface QuizReportChoice {
  id: number
  choice: string
  isCorrect: boolean
  selected: boolean
}

export interface QuizReportQuestion {
  questionId: number
  question: string
  isCorrect: boolean
  choices: Array<QuizReportChoice>
}

export interface QuizReport {
  quizId: number
  correctCount: number
  totalCount: number
  percentage: number
  questions: Array<QuizReportQuestion>
}

// questionId -> chosen choice ids
export type QuizAnswers = Partial<Record<number, Array<number>>>

export function createQuiz(quiz: NewQuiz, idempotencyKey: string) {
  return sendJson<Quiz>(
    'POST',
    '/api/quiz/new',
    { ...quiz, questionsPickingStrategy: 'RANDOM' },
    { 'Idempotency-Key': idempotencyKey },
  )
}

export function submitQuiz(quizId: number, answers: QuizAnswers) {
  const attempts = Object.entries(answers).flatMap(([questionId, choiceIds]) =>
    (choiceIds ?? []).map((choiceId) => ({
      questionId: Number(questionId),
      choiceId,
    })),
  )
  return sendJson<QuizReport>('POST', '/api/quiz/submit', { quizId, attempts })
}

// Questions with several correct choices are answered with checkboxes
export function hasMultipleCorrectChoices(question: QuizQuestion) {
  return question.choices.filter((choice) => choice.isCorrect).length > 1
}

export function isAnswered(answers: QuizAnswers, question: QuizQuestion) {
  return (answers[question.id]?.length ?? 0) > 0
}
