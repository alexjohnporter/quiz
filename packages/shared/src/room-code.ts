// 6-character room codes, unambiguous alphabet (no 0/O, 1/I/L).
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export const ROOM_CODE_LENGTH = 6
export const ROOM_CODE_PATTERN = /^[A-Z2-9]{6}$/

export function generateRoomCode(length: number = ROOM_CODE_LENGTH): string {
  let code = ''
  for (let i = 0; i < length; i++) {
    code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  }
  return code
}

export function isRoomCodeValid(code: string): boolean {
  return ROOM_CODE_PATTERN.test(code)
}
