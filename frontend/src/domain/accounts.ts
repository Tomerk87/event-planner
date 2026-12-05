import { COMMON_PASSWORDS } from './commonPasswords.ts'
import { assertNonEmpty, DomainError } from './errors.ts'
import type { User } from './models.ts'

export interface SignUpInput {
  name: string
  email: string
  password: string
}

export interface SignInInput {
  email: string
  password: string
}

/**
 * A new password (NIST SP 800-63B-4, owner 2026-12-05, D126): at least 12
 * characters, any characters, no required mix of letters, digits or symbols,
 * and none of the common, leaked or easily guessed ones. Passwords set before
 * keep working; the rules apply when a password is next chosen.
 */
export const PASSWORD_MIN_LENGTH = 12
/** NIST asks to allow at least 64; the server accepts up to this. */
export const PASSWORD_MAX_LENGTH = 200

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Emails identify accounts without regard to case or surrounding spaces. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/** Returns the normalized email, or refuses one that is not an address. */
export function assertEmail(email: string): string {
  const normalized = normalizeEmail(email)
  if (!EMAIL_PATTERN.test(normalized)) {
    throw new DomainError('VALIDATION', { field: 'email' })
  }
  return normalized
}

/** Characters as a person counts them: an emoji or a Hebrew letter is one. */
function characterCount(text: string): number {
  return Array.from(text).length
}

function refusePassword(reason: string): never {
  throw new DomainError('VALIDATION', {
    field: 'password',
    reason,
    min: PASSWORD_MIN_LENGTH,
    max: PASSWORD_MAX_LENGTH,
  })
}

/** The same few characters over and over, such as aaaaaaaaaaaa or abcabcabcabc. */
function isRepetition(password: string): boolean {
  const characters = Array.from(password)
  for (let size = 1; size <= 4; size += 1) {
    if (
      characters.length >= size * 3 &&
      characters.every(
        (character, index) => character === characters[index % size],
      )
    ) {
      return true
    }
  }
  return false
}

/** A run up or down the alphabet or the digits, such as 123456789012. */
function isSequence(password: string): boolean {
  const codes = Array.from(password.toLowerCase()).map((character) => {
    const digit = '0123456789'.indexOf(character)
    return digit >= 0
      ? { kind: 'digit', value: digit }
      : { kind: character, value: character.codePointAt(0)! }
  })
  for (const step of [1, -1]) {
    const run = codes.every((code, index) => {
      if (index === 0) {
        return true
      }
      const previous = codes[index - 1]!
      if (code.kind === 'digit' && previous.kind === 'digit') {
        return (previous.value + step + 10) % 10 === code.value
      }
      return (
        code.kind !== 'digit' &&
        previous.kind !== 'digit' &&
        /[a-z]/.test(code.kind) &&
        previous.value + step === code.value
      )
    })
    if (run) {
      return true
    }
  }
  return false
}

/** Words of the person or of this application, which are guessed first. */
function personalWords(context: PasswordContext): string[] {
  const words = ['eventplanner', 'event planner']
  const local = context.email ? normalizeEmail(context.email).split('@')[0] : ''
  if (local && characterCount(local) >= 4) {
    words.push(local)
  }
  const name = context.name?.trim().toLowerCase() ?? ''
  if (characterCount(name) >= 4) {
    words.push(name, name.replace(/\s+/g, ''))
  }
  return words
}

/** What a new password is checked against, besides the lists. */
export interface PasswordContext {
  email?: string
  name?: string
}

/**
 * Validates a sign-up and returns the account details to keep. The password
 * is checked and deliberately not returned: storing and verifying it is the
 * job of the authentication service, never of this application's own data.
 */
export function validateSignUp(
  input: SignUpInput,
  existing: readonly User[],
): Pick<User, 'name' | 'email'> {
  const name = assertNonEmpty(input.name, 'name')
  const email = assertEmail(input.email)
  validateNewPassword(input.password, { email, name })
  if (existing.some((user) => normalizeEmail(user.email) === email)) {
    throw new DomainError('EMAIL_TAKEN')
  }
  return { name, email }
}

/**
 * Checks a new password, chosen at sign-up or with a reset link. Refuses it
 * with VALIDATION on `password`, giving the reason: `short`, `long`,
 * `common` (on the list, a repetition or a sequence) or `personal` (it holds
 * the person's email name, their name, or the application's).
 */
export function validateNewPassword(
  password: string,
  context: PasswordContext = {},
): void {
  const length = characterCount(password)
  if (length < PASSWORD_MIN_LENGTH) {
    refusePassword('short')
  }
  if (length > PASSWORD_MAX_LENGTH) {
    refusePassword('long')
  }
  const lower = password.toLowerCase()
  if (COMMON_PASSWORDS.has(lower) || isRepetition(lower) || isSequence(lower)) {
    refusePassword('common')
  }
  const compact = lower.replace(/\s+/g, '')
  if (
    personalWords(context).some(
      (word) =>
        lower.includes(word) || compact.includes(word.replace(/\s+/g, '')),
    )
  ) {
    refusePassword('personal')
  }
}

/** Checks a sign-in is complete and returns the email to look up. */
export function validateSignIn(input: SignInInput): string {
  const email = assertEmail(input.email)
  // Any password set before the current rules still signs in.
  if (input.password.length === 0) {
    throw new DomainError('VALIDATION', { field: 'password' })
  }
  return email
}

export function findAccountByEmail(
  users: readonly User[],
  email: string,
): User | undefined {
  const normalized = normalizeEmail(email)
  return users.find((user) => normalizeEmail(user.email) === normalized)
}
