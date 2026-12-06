import { Module } from '@nestjs/common'
import { SpacesController } from './spaces.controller.ts'
import { SpacesService } from './spaces.service.ts'
import { VenueAccessService } from './venue-access.service.ts'
import { VenuesController } from './venues.controller.ts'
import { VenuesService } from './venues.service.ts'

/** Venues (V2.2), behind VENUES_ENABLED. */
@Module({
  controllers: [VenuesController, SpacesController],
  providers: [VenueAccessService, VenuesService, SpacesService],
  exports: [VenueAccessService],
})
export class VenuesModule {}
