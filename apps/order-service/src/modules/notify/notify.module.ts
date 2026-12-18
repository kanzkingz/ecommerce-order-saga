import { Module } from '@nestjs/common'

import { NotifyMicroservice } from './notify.microservice'
import { NotifyService } from './notify.service'

@Module({
  controllers: [NotifyMicroservice],
  providers: [NotifyService],
})
export class NotifyModule {}
