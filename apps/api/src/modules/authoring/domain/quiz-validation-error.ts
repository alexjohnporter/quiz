export class QuizValidationError extends Error {
  constructor(public readonly issues: string[]) {
    super(issues.join('; '))
    this.name = 'QuizValidationError'
  }
}
