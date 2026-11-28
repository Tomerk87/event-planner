import { Navigate } from 'react-router'
import { NotFoundPage } from '../../shared/NotFoundPage.tsx'
import { LoadingState } from '../../shared/ui/States.tsx'
import { useVenueWorkspaces } from './venueQueries.ts'

/**
 * `/venues`: the first venue the user belongs to (the venue demo, #22).
 * Without venues, or with none, there is nothing here.
 */
export function VenueHome() {
  const workspaces = useVenueWorkspaces()
  if (workspaces.isPending) {
    return <LoadingState />
  }
  const first = workspaces.data?.[0]
  return first ? (
    <Navigate to={`/venues/${first.organization.id}/events`} replace />
  ) : (
    <NotFoundPage />
  )
}
