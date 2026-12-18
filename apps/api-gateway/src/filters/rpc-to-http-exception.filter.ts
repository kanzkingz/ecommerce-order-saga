import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common'
import { Response } from 'express'

/**
 * Global filter: a microservice's RpcException reaches the gateway as a plain
 * { statusCode, message } object. Without this it would become a 500.
 */
@Catch()
export class RpcToHttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter')

  catch(exception: any, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>()
    const { statusCode, message } = this.resolve(exception)
    if (statusCode >= 500) this.logger.error(exception?.message ?? exception, exception?.stack)
    res.status(statusCode).json({ statusCode, message, error: HttpStatus[statusCode] })
  }

  private resolve(e: any): { statusCode: number; message: string | string[] } {
    if (e instanceof HttpException) {
      const body = e.getResponse() as any
      return { statusCode: e.getStatus(), message: body?.message ?? e.message }
    }
    // RpcException payload from a downstream service
    if (e && typeof e.statusCode === 'number' && e.statusCode >= 400 && e.statusCode < 600) {
      return { statusCode: e.statusCode, message: e.message ?? 'Error' }
    }
    if (e?.name === 'TimeoutError') {
      return { statusCode: 504, message: 'Upstream service timed out' }
    }
    if (e?.code === 'ECONNREFUSED' || /ECONNREFUSED|closed/i.test(e?.message ?? '')) {
      return { statusCode: 503, message: 'Upstream service unavailable' }
    }
    return { statusCode: 500, message: 'Internal server error' }
  }
}
