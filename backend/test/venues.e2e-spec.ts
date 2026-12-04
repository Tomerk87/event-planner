import { createTestApp, type TestApp } from './test-app.ts'

/**
 * Venues on the server (V2.2). Phase 33: the switch. Later phases add the
 * venue routes, each closed while it is off.
 */
describe('the venues switch (VENUES_ENABLED, D116)', () => {
  let off: TestApp
  let on: TestApp

  beforeAll(async () => {
    off = await createTestApp()
    on = await createTestApp({ venuesEnabled: true })
  })
  afterAll(async () => {
    await Promise.all([off.close(), on.close()])
  })

  it('is off by default, and says so to the frontend', async () => {
    const features = await off.browser().get('/api/system/features').expect(200)
    expect((features.body as { venues: boolean }).venues).toBe(false)
  })

  it('tells the frontend when venues are on', async () => {
    const features = await on.browser().get('/api/system/features').expect(200)
    expect((features.body as { venues: boolean }).venues).toBe(true)
  })
})
