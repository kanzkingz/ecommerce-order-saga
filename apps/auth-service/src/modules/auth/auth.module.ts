import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtModule } from '@nestjs/jwt'
import { MongooseModule } from '@nestjs/mongoose'

import { mongooseModels } from '../../mongoose.providers'
import { AuthMicroservice } from './auth.microservice'
import { AuthService } from './auth.service'

@Module({
  imports: [
    MongooseModule.forFeature(mongooseModels),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow('authentication.secret'),
        signOptions: { expiresIn: config.getOrThrow('authentication.expiresIn') },
      }),
    }),
  ],
  controllers: [AuthMicroservice],
  providers: [AuthService],
})
export class AuthModule {}
