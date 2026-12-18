import {
  eq,
  inArray,
  option as optionTable,
  question as questionTable,
  quiz as quizTable,
  type Database,
} from '@quiz/db'
import { Option } from '../domain/option'
import { Question } from '../domain/question'
import { Quiz } from '../domain/quiz'
import type { QuizRepository } from '../domain/quiz-repository'
import { jsonbToPayload, payloadToJsonb } from './question-mapper'

export class DrizzleQuizRepository implements QuizRepository {
  constructor(private readonly db: Database) {}

  async save(quiz: Quiz): Promise<Quiz> {
    await this.db.transaction(async (tx) => {
      await tx.insert(quizTable).values({
        id: quiz.id,
        ownerId: quiz.ownerId,
        title: quiz.title,
        description: quiz.description,
        status: quiz.status,
        createdAt: quiz.createdAt,
        updatedAt: quiz.updatedAt,
      })
      for (const question of quiz.questions) {
        await tx.insert(questionTable).values({
          id: question.id,
          quizId: quiz.id,
          type: question.type,
          prompt: question.prompt,
          payload: payloadToJsonb(question),
          durationMs: question.durationMs,
          position: question.position,
        })
        for (const option of question.options) {
          await tx.insert(optionTable).values({
            id: option.id,
            questionId: question.id,
            text: option.text,
            isCorrect: option.isCorrect,
            position: option.position,
          })
        }
      }
    })
    return quiz
  }

  async findById(id: string): Promise<Quiz | null> {
    const row = await this.db.query.quiz.findFirst({ where: eq(quizTable.id, id) })
    if (!row) return null

    const questionRows = await this.db.query.question.findMany({
      where: eq(questionTable.quizId, id),
      orderBy: questionTable.position,
    })

    const questionIds = questionRows.map((q) => q.id)
    const optionRows =
      questionIds.length > 0
        ? await this.db.query.option.findMany({
            where: inArray(optionTable.questionId, questionIds),
            orderBy: optionTable.position,
          })
        : []

    const questions = questionRows.map((q) => {
      const media = jsonbToPayload(q.type, q.payload)
      const options = optionRows
        .filter((o) => o.questionId === q.id)
        .map((o) => new Option(o.id, o.text, o.isCorrect, o.position))
      return new Question(
        q.id,
        q.type,
        q.prompt,
        q.durationMs,
        q.position,
        media.imageUrl,
        media.audioUrl,
        options,
      )
    })

    return new Quiz(
      row.id,
      row.ownerId,
      row.title,
      row.description,
      row.status,
      questions,
      row.createdAt,
      row.updatedAt,
    )
  }

  async addQuestion(quizId: string, question: Question): Promise<Question> {
    await this.db.transaction(async (tx) => {
      await tx.insert(questionTable).values({
        id: question.id,
        quizId,
        type: question.type,
        prompt: question.prompt,
        payload: payloadToJsonb(question),
        durationMs: question.durationMs,
        position: question.position,
      })
      for (const option of question.options) {
        await tx.insert(optionTable).values({
          id: option.id,
          questionId: question.id,
          text: option.text,
          isCorrect: option.isCorrect,
          position: option.position,
        })
      }
      await tx
        .update(quizTable)
        .set({ updatedAt: new Date() })
        .where(eq(quizTable.id, quizId))
    })
    return question
  }

  async addOption(quizId: string, questionId: string, option: Option): Promise<Option> {
    await this.db.transaction(async (tx) => {
      await tx.insert(optionTable).values({
        id: option.id,
        questionId,
        text: option.text,
        isCorrect: option.isCorrect,
        position: option.position,
      })
      await tx
        .update(quizTable)
        .set({ updatedAt: new Date() })
        .where(eq(quizTable.id, quizId))
    })
    return option
  }
}
