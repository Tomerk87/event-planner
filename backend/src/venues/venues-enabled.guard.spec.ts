import { describe, expect, it } from 'vitest'
import type { AppConfig } from '../config.ts'
import { DomainError } from '../domain/errors.ts'
import { VenuesEnabledGuard } from './venues-enabled.guard.ts'

function guard(venuesEnabled: boolean) {
  return new VenuesEnabledGuard({ venuesEnabled } as AppConfig)
}

describe('VenuesEnabledGuard (D116)', () => {
  it('lets a venue route through while venues are on', () => {
    expect(guard(true).canActivate()).toBe(true)
  })

  it('answers "not found" while venues are off, as if the route did not exist', () => {
    let error: unknown
    try {
      guard(false).canActivate()
    } catch (caught) {
      error = caught
    }
    expect(error).toBeInstanceOf(DomainError)
    expect((error as DomainError).code).toBe('NOT_FOUND')
  })
})
