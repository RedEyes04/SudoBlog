import { createHash } from 'node:crypto'
import bcrypt from 'bcryptjs'

// bcrypt only uses 72 bytes. Include the boundary so adding a suffix to a
// newly saved 72-byte password cannot authenticate with the same prefix.
const longPasswordFormat = 'bcrypt-sha256:'

function digest(password: string) {
  return createHash('sha256').update(password).digest('base64')
}

export async function hashPassword(password: string, rounds: number) {
  if (Buffer.byteLength(password) < 72) return bcrypt.hash(password, rounds)
  return longPasswordFormat + await bcrypt.hash(digest(password), rounds)
}

export function verifyPassword(password: string, hash: string) {
  if (hash.startsWith(longPasswordFormat)) {
    return bcrypt.compare(digest(password), hash.slice(longPasswordFormat.length))
  }
  return bcrypt.compare(password, hash)
}
