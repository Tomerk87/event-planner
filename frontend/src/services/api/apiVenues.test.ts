import { describe, expect, it } from 'vitest'
import { DomainError, type DomainErrorCode } from '../../domain/errors.ts'
import { createApiBackend } from './apiBackend.ts'
import { createApiVenues } from './apiVenues.ts'
import type { Http } from './http.ts'

/** A server answering only its features; counts the requests. */
function server(features: () => Promise<unknown>) {
  const requests: string[] = []
  const answer = async (path: string): Promise<never> => {
    requests.push(path)
    if (path === '/system/features') {
      return (await features()) as never
    }
    throw new Error(`unexpected request ${path}`)
  }
  const http: Http = {
    get: answer,
    post: answer,
    put: answer,
    delete: answer,
    download: answer,
    upload: answer,
  }
  return { http, requests }
}

async function codeOf(action: Promise<unknown>): Promise<DomainErrorCode> {
  try {
    await action
  } catch (error) {
    if (error instanceof DomainError) {
      return error.code
    }
    throw error
  }
  throw new Error('expected a refusal')
}

const limits = {}

describe('venues for real accounts before their server side (Phase 34b)', () => {
  it('shows no venues and no notices, so every page looks as before', async () => {
    const { http, requests } = server(async () => ({ email: false, limits }))
    const venues = createApiVenues(http)
    expect(await venues.listWorkspaces()).toEqual([])
    expect(await venues.listNotices()).toEqual([])
    expect(await venues.listNotices('event-1')).toEqual([])
    // Nothing is asked of the server for them.
    expect(requests).toEqual([])
  })

  it('answers "not found" while the server has venues off', async () => {
    const { http } = server(async () => ({
      email: false,
      limits,
      venues: false,
    }))
    const venues = createApiVenues(http)
    expect(await codeOf(venues.getWorkspace('org-1'))).toBe('NOT_FOUND')
    expect(await codeOf(venues.getClientInvitation('token'))).toBe('NOT_FOUND')
  })

  it('reads a server from before Phase 33, without the setting, as off', async () => {
    const { http } = server(async () => ({ email: false, limits }))
    const venues = createApiVenues(http)
    expect(await codeOf(venues.listSpaces('org-1'))).toBe('NOT_FOUND')
  })

  it('says "not available yet" for a part not built, with the server on', async () => {
    const { http, requests } = server(async () => ({
      email: false,
      limits,
      venues: true,
    }))
    const venues = createApiVenues(http)
    expect(await codeOf(venues.getTeam('org-1'))).toBe('UNAVAILABLE')
    expect(await codeOf(venues.createEvent('org-1', {} as never))).toBe(
      'UNAVAILABLE',
    )
    expect(await codeOf(venues.handleNotice('event-1', 'notice-1'))).toBe(
      'UNAVAILABLE',
    )
    // The server's setting is asked once.
    expect(requests).toEqual(['/system/features'])
  })

  it('asks again after the server could not answer', async () => {
    let fail = true
    const { http, requests } = server(async () => {
      if (fail) {
        throw new DomainError('UNAVAILABLE')
      }
      return { email: false, limits, venues: true }
    })
    const venues = createApiVenues(http)
    expect(await codeOf(venues.getWorkspace('org-1'))).toBe('NOT_FOUND')
    fail = false
    expect(await codeOf(venues.getWorkspace('org-1'))).toBe('UNAVAILABLE')
    expect(requests).toHaveLength(2)
  })

  it('is there only with VITE_VENUES_ENABLED', () => {
    const preferences = {
      getGuestColumns: async () => null,
      setGuestColumns: async () => undefined,
      getSidebarCollapsed: async () => false,
      setSidebarCollapsed: async () => undefined,
    }
    const session = { workspace: 'account' as const, userId: 'u1' }
    const off = createApiBackend({ baseUrl: '/api', preferences })
    const on = createApiBackend({ baseUrl: '/api', preferences, venues: true })
    expect(off.servicesFor(session).venues).toBeNull()
    expect(on.servicesFor(session).venues).not.toBeNull()
  })
})
