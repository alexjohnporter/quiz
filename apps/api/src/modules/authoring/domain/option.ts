import { randomUUID } from 'node:crypto'

export class Option {
  constructor(
    public readonly id: string,
    public readonly text: string,
    public readonly isCorrect: boolean,
    public readonly position: number,
  ) {}

  static create(text: string, isCorrect: boolean, position: number): Option {
    return new Option(randomUUID(), text, isCorrect, position)
  }
}
