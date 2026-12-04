import { Inject, Injectable, type CanActivate } from '@nestjs/common'
import { APP_CONFIG, type AppConfig } from '../config.ts'
import { DomainError } from '../domain/errors.ts'

/**
 * Closes a venue route while venues are off (`VENUES_ENABLED`, D116): it
 * answers "not found", as if the route did not exist, so a server without
 * venues reveals nothing about them. Every venue controller uses it.
 */
@Injectable()
export class VenuesEnabledGuard implements CanActivate {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  canActivate(): boolean {
    if (!this.config.venuesEnabled) {
      throw new DomainError('NOT_FOUND', { entity: 'route' })
    }
    return true
  }
}
