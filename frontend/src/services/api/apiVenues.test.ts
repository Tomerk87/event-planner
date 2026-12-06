import { describe, expect, it } from 'vitest'
import { DomainError, type DomainErrorCode } from '../../domain/errors.ts'
// The backend's API description, written by `npm run openapi` there.
import openApi from '../../../../backend/openapi.json'
import { createApiBackend } from './apiBackend.ts'
import { createApiVenues } from './apiVenues.ts'
import type { Http } from './http.ts'

interface Call {
  method: string
  path: string
  body?: unknown
}

/**
 * A server that answers its features and records every other request. With
 * venues off, the venue routes answer "not found", as the real one does.
 */
function server(options: { venues?: boolean; failFeatures?: () => boolean }) {
  const calls: Call[] = []
  const answer =
    (method: string) =>
    async (path: string, body?: unknown): Promise<never> => {
      calls.push({ method, path, ...(body === undefined ? {} : { body }) })
      if (path === '/system/features') {
        if (options.failFeatures?.()) {
          throw new DomainError('UNAVAILABLE')
        }
        return { email: false, limits: {}, venues: options.venues } as never
      }
      if (path.startsWith('/venues') && options.venues !== true) {
        throw new DomainError('NOT_FOUND', { entity: 'route' })
      }
      return (path === '/venues' ? [] : undefined) as never
    }
  const http: Http = {
    get: answer('GET'),
    post: answer('POST'),
    put: answer('PUT'),
    delete: answer('DELETE'),
    download: answer('POST'),
    upload: answer('POST'),
  }
  return { http, calls }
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

/** Whether a request matches a route of the backend's API description. */
function documented({ method, path }: Call): boolean {
  const paths = openApi.paths as Record<string, Record<string, unknown>>
  return Object.entries(paths).some(([route, operations]) => {
    const pattern = new RegExp(
      `^${route.replace(/^\/api/, '').replace(/\{[^}]+\}/g, '[^/]+')}$`,
    )
    return pattern.test(path) && method.toLowerCase() in operations
  })
}

describe('venues for real accounts (Phases 34b–36)', () => {
  it('calls the server for the workspace, settings and team (Phase 35)', async () => {
    const { http, calls } = server({ venues: true })
    const venues = createApiVenues(http, () => 'he')
    await venues.listWorkspaces()
    await venues.getWorkspace('org 1')
    await venues.updateOrganization('org-1', {
      name: 'Hall',
      defaultLanguage: 'en',
      contactEmail: null,
      contactPhone: null,
    })
    await venues.getTeam('org-1')
    await venues.inviteMember('org-1', {
      email: 'a@example.com',
      role: 'VENUE_MANAGER',
    })
    await venues.changeMemberRole('org-1', 'usr-2', 'VENUE_OWNER')
    await venues.removeMember('org-1', 'usr-2')
    await venues.resendMemberInvitation('org-1', 'a@example.com')
    await venues.cancelMemberInvitation('org-1', 'a@example.com')
    expect(calls).toEqual([
      { method: 'GET', path: '/venues' },
      { method: 'GET', path: '/venues/org%201' },
      {
        method: 'PUT',
        path: '/venues/org-1',
        body: {
          name: 'Hall',
          defaultLanguage: 'en',
          contactEmail: null,
          contactPhone: null,
        },
      },
      { method: 'GET', path: '/venues/org-1/team' },
      {
        method: 'POST',
        path: '/venues/org-1/team/invitations',
        body: { email: 'a@example.com', role: 'VENUE_MANAGER', language: 'he' },
      },
      {
        method: 'PUT',
        path: '/venues/org-1/team/members/usr-2',
        body: { role: 'VENUE_OWNER' },
      },
      { method: 'DELETE', path: '/venues/org-1/team/members/usr-2' },
      {
        method: 'POST',
        path: '/venues/org-1/team/invitations/resend',
        body: { email: 'a@example.com', language: 'he' },
      },
      {
        method: 'POST',
        path: '/venues/org-1/team/invitations/cancel',
        body: { email: 'a@example.com' },
      },
    ])
    // Every request is one the server describes.
    expect(calls.filter((call) => !documented(call))).toEqual([])
  })

  it('calls the server for spaces and layout templates (Phase 36)', async () => {
    const { http, calls } = server({ venues: true })
    const venues = createApiVenues(http)
    const space = {
      name: 'Main Hall',
      address: '12 Orchard Lane',
      maxPeople: 250,
      maxTables: null,
      timeZone: 'Asia/Jerusalem',
    }
    const table = { number: 1, capacity: 10, shape: 'CIRCLE' as const }
    await venues.listSpaces('org-1')
    await venues.getSpace('org-1', 'spc-1')
    await venues.createSpace('org-1', space)
    await venues.updateSpace('org-1', 'spc-1', space)
    await venues.setSpaceArchived('org-1', 'spc-1', true)
    await venues.createTemplate('org-1', 'spc-1', 'Rounds')
    await venues.getTemplate('org-1', 'tpl-1')
    await venues.renameTemplate('org-1', 'tpl-1', 'Gala')
    await venues.duplicateTemplate('org-1', 'tpl-1')
    await venues.setTemplateArchived('org-1', 'tpl-1', false)
    await venues.saveTemplateLayout('org-1', 'tpl-1', {} as never)
    await venues.addTemplateTable('org-1', 'tpl-1', table)
    await venues.updateTemplateTable('org-1', 'tpl-1', 1, table)
    await venues.removeTemplateTable('org-1', 'tpl-1', 1).catch(() => null)
    expect(calls.map((call) => `${call.method} ${call.path}`)).toEqual([
      'GET /venues/org-1/spaces',
      'GET /venues/org-1/spaces/spc-1',
      'POST /venues/org-1/spaces',
      'PUT /venues/org-1/spaces/spc-1',
      'PUT /venues/org-1/spaces/spc-1/archived',
      'POST /venues/org-1/spaces/spc-1/templates',
      'GET /venues/org-1/templates/tpl-1',
      'PUT /venues/org-1/templates/tpl-1/name',
      'POST /venues/org-1/templates/tpl-1/duplicate',
      'PUT /venues/org-1/templates/tpl-1/archived',
      'PUT /venues/org-1/templates/tpl-1/layout',
      'POST /venues/org-1/templates/tpl-1/tables',
      'PUT /venues/org-1/templates/tpl-1/tables/1',
      'DELETE /venues/org-1/templates/tpl-1/tables/1',
      // The template is read again after a table is removed.
      'GET /venues/org-1/templates/tpl-1',
    ])
    expect(calls.filter((call) => !documented(call))).toEqual([])
  })

  it('shows no venues while the server has them off, so every page looks as before', async () => {
    const { http } = server({ venues: false })
    const venues = createApiVenues(http)
    expect(await venues.listWorkspaces()).toEqual([])
    expect(await venues.listNotices()).toEqual([])
    expect(await codeOf(venues.getWorkspace('org-1'))).toBe('NOT_FOUND')
  })

  it('opens a venue’s pages before their parts are built: an empty list of events', async () => {
    const { http, calls } = server({ venues: true })
    const venues = createApiVenues(http)
    expect(await venues.listEvents('org-1')).toEqual([])
    expect(await venues.listNotices('event-1')).toEqual([])
    expect(calls).toEqual([])
  })

  it('says "not available yet" for a part not built, and "not found" with venues off', async () => {
    const on = createApiVenues(server({ venues: true }).http)
    expect(await codeOf(on.createEvent('org-1', {} as never))).toBe(
      'UNAVAILABLE',
    )
    expect(await codeOf(on.getClientInvitation('token'))).toBe('UNAVAILABLE')
    expect(await codeOf(on.handleNotice('event-1', 'notice-1'))).toBe(
      'UNAVAILABLE',
    )
    const off = createApiVenues(server({ venues: false }).http)
    expect(await codeOf(off.getEventPeople('org-1', 'event-1'))).toBe(
      'NOT_FOUND',
    )
    // A server from before Phase 33 says nothing about venues: off.
    const old = createApiVenues(server({}).http)
    expect(await codeOf(old.inviteClient('org-1', 'event-1', 'a@b.co'))).toBe(
      'NOT_FOUND',
    )
  })

  it('asks the server’s setting once, and again after it could not answer', async () => {
    let fail = true
    const { http, calls } = server({ venues: true, failFeatures: () => fail })
    const venues = createApiVenues(http)
    expect(await codeOf(venues.getEventPeople('org-1', 'evt-1'))).toBe(
      'NOT_FOUND',
    )
    fail = false
    expect(await codeOf(venues.getEventPeople('org-1', 'evt-1'))).toBe(
      'UNAVAILABLE',
    )
    expect(await codeOf(venues.createEvent('org-1', {} as never))).toBe(
      'UNAVAILABLE',
    )
    expect(calls.map((call) => call.path)).toEqual([
      '/system/features',
      '/system/features',
    ])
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
