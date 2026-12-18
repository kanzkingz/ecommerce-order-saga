import { ClientProxy } from '@nestjs/microservices'
import { firstValueFrom, timeout } from 'rxjs'

import { RPC_TIMEOUT_MS } from '../constants'

/**
 * Request-response call to a microservice. Errors are left as they come
 * ({ statusCode, message } from RpcException, TimeoutError, ECONNREFUSED)
 * and turned into HTTP responses by RpcToHttpExceptionFilter.
 */
export const call = <T>(client: ClientProxy, pattern: string, data: unknown = {}) =>
  firstValueFrom(client.send<T>(pattern, data).pipe(timeout(RPC_TIMEOUT_MS)))
