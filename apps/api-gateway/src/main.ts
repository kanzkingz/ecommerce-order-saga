import { Logger, ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'

import { PREFIX, SERVICE_NAME } from './constants'
import { AppModule } from './modules/app/app.module'
import { setupSwagger } from './swagger'

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule)
  const config = app.get(ConfigService)
  app.useBodyParser('json', { limit: '200kb' }) // room for a profile photo data URL
  app.setGlobalPrefix(PREFIX)
  app.enableCors({ origin: config.getOrThrow('corsOrigin'), credentials: true })
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
  app.enableShutdownHooks()
  setupSwagger(app)
  const port = config.getOrThrow<number>('port')
  await app.listen(port)
  new Logger(SERVICE_NAME).log(`HTTP on :${port}/${PREFIX}  (Swagger: /docs)`)
}

bootstrap()
