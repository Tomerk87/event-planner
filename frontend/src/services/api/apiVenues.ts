import { DomainError, isDomainError } from '../../domain/errors.ts'
import type { Language } from '../../i18n/languages.ts'
import type {
  LayoutTemplate,
  VenueOrganization,
  VenueSpace,
} from '../../domain/venues.ts'
import type {
  ServerFeatures,
  SpaceDetails,
  SpaceSummary,
  TemplateDetails,
  VenueTeam,
  VenueWorkspace,
  VenuesService,
} from '../contracts/index.ts'
import type { Http } from './http.ts'

const at = (id: string) => encodeURIComponent(id)

/**
 * Venues for real accounts (V2.2), on with `VITE_VENUES_ENABLED`. Each backend
 * phase (PLAN.md 35–41) replaces its operations here with calls to the server,
 * and switches on its part of the venue contract on the API
 * (`api-test/venues.test.ts`).
 *
 * Until then an operation answers as a server without venues would: the two
 * lists every page reads (the user's venues, the client's venue notices) are
 * empty, so the application looks and works as before; anything else is "not
 * found", or "not available yet" when the server has venues on but this part
 * is not built. The server says whether it has venues on
 * (`/api/system/features`, `VENUES_ENABLED`).
 */
export function createApiVenues(
  http: Http,
  /** The interface language, for the emails a request sends (D88). */
  language: () => Language = () => 'en',
): VenuesService {
  const venue = (organizationId: string) => `/venues/${at(organizationId)}`
  const template = (organizationId: string, templateId: string) =>
    `${venue(organizationId)}/templates/${at(templateId)}`
  let serverVenues: Promise<boolean> | null = null
  /** Asked once; asked again after a failed answer. */
  function serverHasVenues(): Promise<boolean> {
    serverVenues ??= http
      .get<ServerFeatures>('/system/features')
      .then((features) => features.venues === true)
      .catch(() => {
        serverVenues = null
        return false
      })
    return serverVenues
  }

  /** An operation whose server side comes in the given phase. */
  const pending = (phase: number) => async (): Promise<never> => {
    if (!(await serverHasVenues())) {
      throw new DomainError('NOT_FOUND', { entity: 'venue' })
    }
    throw new DomainError('UNAVAILABLE', { phase })
  }

  return {
    // Phase 35: the workspace, its settings and team. A server with venues
    // off answers "not found": no venues, so the app looks as before.
    listWorkspaces: async () => {
      try {
        return await http.get<VenueWorkspace[]>('/venues')
      } catch (error) {
        if (isDomainError(error, 'NOT_FOUND')) {
          return []
        }
        throw error
      }
    },
    getWorkspace: (organizationId) =>
      http.get<VenueWorkspace>(venue(organizationId)),
    updateOrganization: (organizationId, input) =>
      http.put<VenueOrganization>(venue(organizationId), input),
    getTeam: (organizationId) =>
      http.get<VenueTeam>(`${venue(organizationId)}/team`),
    inviteMember: (organizationId, input) =>
      http.post<{ joined: boolean }>(
        `${venue(organizationId)}/team/invitations`,
        {
          email: input.email,
          role: input.role,
          language: language(),
        },
      ),
    changeMemberRole: (organizationId, userId, role) =>
      http.put<void>(`${venue(organizationId)}/team/members/${at(userId)}`, {
        role,
      }),
    removeMember: (organizationId, userId) =>
      http.delete(`${venue(organizationId)}/team/members/${at(userId)}`),
    resendMemberInvitation: (organizationId, email) =>
      http.post<void>(`${venue(organizationId)}/team/invitations/resend`, {
        email,
        language: language(),
      }),
    cancelMemberInvitation: (organizationId, email) =>
      http.post<void>(`${venue(organizationId)}/team/invitations/cancel`, {
        email,
      }),
    // Phase 36: spaces and layout templates.
    listSpaces: (organizationId) =>
      http.get<SpaceSummary[]>(`${venue(organizationId)}/spaces`),
    getSpace: (organizationId, spaceId) =>
      http.get<SpaceDetails>(`${venue(organizationId)}/spaces/${at(spaceId)}`),
    createSpace: (organizationId, input) =>
      http.post<VenueSpace>(`${venue(organizationId)}/spaces`, input),
    updateSpace: (organizationId, spaceId, input) =>
      http.put<VenueSpace>(
        `${venue(organizationId)}/spaces/${at(spaceId)}`,
        input,
      ),
    setSpaceArchived: (organizationId, spaceId, archived) =>
      http.put<VenueSpace>(
        `${venue(organizationId)}/spaces/${at(spaceId)}/archived`,
        { archived },
      ),
    createTemplate: (organizationId, spaceId, name) =>
      http.post<LayoutTemplate>(
        `${venue(organizationId)}/spaces/${at(spaceId)}/templates`,
        { name },
      ),
    getTemplate: (organizationId, templateId) =>
      http.get<TemplateDetails>(template(organizationId, templateId)),
    renameTemplate: (organizationId, templateId, name) =>
      http.put<LayoutTemplate>(`${template(organizationId, templateId)}/name`, {
        name,
      }),
    duplicateTemplate: (organizationId, templateId) =>
      http.post<LayoutTemplate>(
        `${template(organizationId, templateId)}/duplicate`,
      ),
    setTemplateArchived: (organizationId, templateId, archived) =>
      http.put<LayoutTemplate>(
        `${template(organizationId, templateId)}/archived`,
        { archived },
      ),
    saveTemplateLayout: (organizationId, templateId, input) =>
      http.put<LayoutTemplate>(
        `${template(organizationId, templateId)}/layout`,
        input,
      ),
    addTemplateTable: (organizationId, templateId, input) =>
      http.post<LayoutTemplate>(
        `${template(organizationId, templateId)}/tables`,
        input,
      ),
    updateTemplateTable: (organizationId, templateId, number, input) =>
      http.put<LayoutTemplate>(
        `${template(organizationId, templateId)}/tables/${number}`,
        input,
      ),
    // A DELETE's answer isn't read, so the template is read after it.
    removeTemplateTable: async (organizationId, templateId, number) => {
      await http.delete(
        `${template(organizationId, templateId)}/tables/${number}`,
      )
      return (
        await http.get<TemplateDetails>(template(organizationId, templateId))
      ).template
    },
    // Phase 37: the venue's events; the list is empty until then.
    listEvents: async () => [],
    createEvent: pending(37),
    // Phase 38: the client invitation.
    getEventPeople: pending(38),
    inviteClient: pending(38),
    resendClientInvitation: pending(38),
    revokeClientInvitation: pending(38),
    getClientInvitation: pending(38),
    acceptClientInvitation: pending(38),
    // Phase 40: the client's team.
    getClientTeam: pending(40),
    inviteToClientTeam: pending(40),
    changeClientTeamRole: pending(40),
    removeFromClientTeam: pending(40),
    // Phase 41: the venue's changes under the client.
    listNotices: async () => [],
    markNoticesRead: pending(41),
    handleNotice: pending(41),
  }
}
