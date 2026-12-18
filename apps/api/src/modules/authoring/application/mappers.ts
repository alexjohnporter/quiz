import type { OptionDetail, QuestionDetail, QuizDetail } from '@quiz/shared'
import type { Option } from '../domain/option'
import type { Question } from '../domain/question'
import type { Quiz } from '../domain/quiz'

export function toOptionDetail(option: Option): OptionDetail {
  return {
    id: option.id,
    text: option.text,
    isCorrect: option.isCorrect,
    position: option.position,
  }
}

export function toQuestionDetail(question: Question): QuestionDetail {
  return {
    id: question.id,
    type: question.type,
    prompt: question.prompt,
    durationMs: question.durationMs,
    position: question.position,
    imageUrl: question.imageUrl,
    audioUrl: question.audioUrl,
    options: question.options.map(toOptionDetail),
  }
}

export function toQuizDetail(quiz: Quiz): QuizDetail {
  return {
    id: quiz.id,
    ownerId: quiz.ownerId,
    title: quiz.title,
    description: quiz.description,
    status: quiz.status,
    questions: quiz.questions.map(toQuestionDetail),
    createdAt: quiz.createdAt.toISOString(),
    updatedAt: quiz.updatedAt.toISOString(),
  }
}
