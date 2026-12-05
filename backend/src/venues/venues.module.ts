import { Module } from '@nestjs/common'
import { VenueAccessService } from './venue-access.service.ts'
import { VenuesController } from './venues.controller.ts'
import { VenuesService } from './venues.service.ts'

/** Venues (V2.2), behind VENUES_ENABLED. */
@Module({
  controllers: [VenuesController],
  providers: [VenueAccessService, VenuesService],
  exports: [VenueAccessService],
})
export class VenuesModule {}
