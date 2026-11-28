import { afterEach, describe, expect, it, vi } from 'vitest'
import { generateDemoState } from './generator.ts'
import { createMockServices } from './mockServices.ts'
import { createMemoryPersistence } from './persistence.ts'
import { DATASET_VERSION, type StoredDemo } from './state.ts'

const NOW = new Date('2026-10-12T09:00:00.000Z')

function demo(persistence = createMemoryPersistence<StoredDemo>()) {
  return {
    persistence,
    services: createMockServices({
      persistence,
      now: () => NOW,
      venues: true,
    }),
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the venue demo (Phase 31)', () => {
  it('keeps its changes across a reload of the page', async () => {
    const { persistence, services } = demo()
    await services.venues!.createSpace('org-1', {
      name: 'Lakeside Terrace',
      address: 'Lake Road 1',
      maxPeople: 80,
      maxTables: null,
      timeZone: 'Asia/Jerusalem',
      photo: null,
    })
    await services.demo!.setViewAs('CLIENT')

    // A new provider on the same browser storage: the page reloaded.
    const reloaded = createMockServices({
      persistence,
      now: () => NOW,
      venues: true,
    })
    expect((await reloaded.demo!.getViewAs())?.view).toBe('CLIENT')
    await reloaded.demo!.setViewAs('SELF')
    const spaces = await reloaded.venues!.listSpaces('org-1')
    expect(
      spaces.some((summary) => summary.space.name === 'Lakeside Terrace'),
    ).toBe(true)
  })

  it('goes back to the sample venue, as the owner, on Reset Demo', async () => {
    const { services } = demo()
    const before = (await services.venues!.listSpaces('org-1')).length
    await services.venues!.createSpace('org-1', {
      name: 'Lakeside Terrace',
      address: 'Lake Road 1',
      maxPeople: 80,
      maxTables: null,
      timeZone: 'Asia/Jerusalem',
      photo: null,
    })
    await services.demo!.setViewAs('CLIENT')
    await services.demo!.reset()
    expect((await services.demo!.getViewAs())?.view).toBe('SELF')
    expect(await services.venues!.listSpaces('org-1')).toHaveLength(before)
  })

  it('makes no network request, as owner or as client', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const { services } = demo(
      createMemoryPersistence<StoredDemo>({
        version: DATASET_VERSION,
        state: generateDemoState(NOW),
      }),
    )
    const view = (await services.demo!.getViewAs())!
    await services.venues!.listEvents('org-1')
    await services.venues!.getEventPeople('org-1', view.client.eventId)
    await services.demo!.setViewAs('CLIENT')
    await services.venues!.getClientTeam(view.client.eventId)
    await services.venues!.listNotices()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('keeps each browser’s venue demo its own', async () => {
    const first = demo()
    const second = demo()
    await first.services.venues!.createSpace('org-1', {
      name: 'Only Here',
      address: 'A',
      maxPeople: 50,
      maxTables: null,
      timeZone: 'Asia/Jerusalem',
      photo: null,
    })
    const other = await second.services.venues!.listSpaces('org-1')
    expect(other.some((summary) => summary.space.name === 'Only Here')).toBe(
      false,
    )
  })
})
