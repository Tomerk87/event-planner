import { describe, expect, it } from 'vitest'
import {
  findAccountByEmail,
  normalizeEmail,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  validateNewPassword,
  validateSignIn,
  validateSignUp,
} from './accounts.ts'
import { DomainError } from './errors.ts'
import type { User } from './models.ts'

const existing: User[] = [
  { id: 'usr-1', name: 'Dana', email: 'dana@example.com', isSuperUser: false },
]
const valid = {
  name: ' Riley Stone ',
  email: ' Riley@Example.com ',
  password: 'violet harbor kite',
}

function failure(action: () => unknown): DomainError {
  try {
    action()
  } catch (error) {
    if (error instanceof DomainError) {
      return error
    }
    throw error
  }
  throw new Error('expected a DomainError')
}

describe('sign-up', () => {
  it('returns the tidied name and email, and never the password', () => {
    const account = validateSignUp(valid, existing)

    expect(account).toEqual({ name: 'Riley Stone', email: 'riley@example.com' })
    expect(JSON.stringify(account)).not.toContain(valid.password)
  })

  it.each([
    ['name', { ...valid, name: '  ' }],
    ['email', { ...valid, email: 'not-an-email' }],
    ['email', { ...valid, email: 'a@b' }],
    ['email', { ...valid, email: 'a b@example.com' }],
    ['password', { ...valid, password: 'violet kite' }],
  ])('rejects an invalid %s', (field, input) => {
    const error = failure(() => validateSignUp(input, existing))

    expect(error.code).toBe('VALIDATION')
    expect(error.details.field).toBe(field)
  })

  it('rejects an email that already has an account, whatever its case', () => {
    expect(
      failure(() =>
        validateSignUp({ ...valid, email: 'DANA@example.com' }, existing),
      ).code,
    ).toBe('EMAIL_TAKEN')
  })
})

describe('sign-in', () => {
  it('returns the email to look up', () => {
    expect(validateSignIn({ email: ' Dana@Example.com', password: 'x' })).toBe(
      'dana@example.com',
    )
  })

  it.each([
    ['email', { email: 'dana', password: 'x' }],
    ['password', { email: 'dana@example.com', password: '' }],
  ])('rejects a missing or invalid %s', (field, input) => {
    expect(failure(() => validateSignIn(input)).details.field).toBe(field)
  })
})

describe('accounts by email', () => {
  it('ignores case and surrounding spaces', () => {
    expect(normalizeEmail('  A@B.Com ')).toBe('a@b.com')
    expect(findAccountByEmail(existing, ' DANA@EXAMPLE.COM ')?.id).toBe('usr-1')
    expect(findAccountByEmail(existing, 'other@example.com')).toBeUndefined()
  })
})

describe('a new password (NIST SP 800-63B-4, D126)', () => {
  const reason = (password: string, context = {}) => {
    try {
      validateNewPassword(password, context)
      return 'accepted'
    } catch (error) {
      if (error instanceof DomainError) {
        expect(error.details).toMatchObject({
          field: 'password',
          min: 12,
          max: 200,
        })
        return error.details.reason
      }
      throw error
    }
  }

  it('needs 12 characters, counted as a person counts them', () => {
    expect(PASSWORD_MIN_LENGTH).toBe(12)
    expect(reason('violet kite')).toBe('short')
    expect(reason('violet kites')).toBe('accepted')
    // A Hebrew letter or an emoji counts as one character: six emoji are
    // 12 units to JavaScript, but 6 characters.
    expect(reason('שלום עולם 🙂🙂')).toBe('accepted')
    expect('🙂'.repeat(6).length).toBe(12)
    expect(reason('🙂'.repeat(6))).toBe('short')
  })

  it('allows any characters and no required mix, up to 200', () => {
    expect(reason('correct horse battery staple')).toBe('accepted')
    expect(reason('lowercaseonlylong')).toBe('accepted')
    expect(reason('x7'.repeat(PASSWORD_MAX_LENGTH / 2) + 'q')).toBe('long')
    expect(reason('a1b2c3d4e5f6g7h8')).toBe('accepted')
  })

  it('refuses common and leaked passwords, in any case', () => {
    expect(reason('qwerty123456')).toBe('common')
    expect(reason('Password1234')).toBe('common')
    expect(reason('1q2w3e4r5t6y')).toBe('common')
  })

  it('refuses repetitions and straight runs', () => {
    expect(reason('aaaaaaaaaaaa')).toBe('common')
    expect(reason('abcabcabcabc')).toBe('common')
    expect(reason('ab12ab12ab12')).toBe('common')
    expect(reason('123456789012')).toBe('common')
    expect(reason('987654321098')).toBe('common')
    expect(reason('abcdefghijklm')).toBe('common')
    expect(reason('ZYXWVUTSRQPON')).toBe('common')
    expect(reason('abcdefghij12')).toBe('accepted')
  })

  it('refuses the person’s email name, their name and the application’s', () => {
    const person = { email: 'riley.stone@example.com', name: 'Riley Stone' }
    expect(reason('riley.stone2026!', person)).toBe('personal')
    expect(reason('I am RileyStone ok', person)).toBe('personal')
    expect(reason('my riley stone code', person)).toBe('personal')
    expect(reason('MyEventPlanner99', person)).toBe('personal')
    expect(reason('event planner rocks', person)).toBe('personal')
    expect(reason('violet harbor kite', person)).toBe('accepted')
    // Short names and email names are too common to refuse.
    expect(
      reason('bob is my uncle', { email: 'bob@example.com', name: 'Bo' }),
    ).toBe('accepted')
  })

  it('checks the person at sign-up', () => {
    expect(
      failure(() =>
        validateSignUp({ ...valid, password: 'riley stone secret' }, existing),
      ).details,
    ).toMatchObject({ field: 'password', reason: 'personal' })
  })

  it('still signs in with a password set before the rules', () => {
    expect(
      validateSignIn({ email: 'dana@example.com', password: '12345678' }),
    ).toBe('dana@example.com')
  })
})
