import { RpcException } from '@nestjs/microservices';
import { Types } from 'mongoose';
import type { RpcErrorBody } from '@shop/shared';

/** Errors crossing a service boundary must be RpcException; the gateway maps statusCode to HTTP. */
export const rpcError = (statusCode: number, message: string) =>
  new RpcException({ statusCode, message } satisfies RpcErrorBody);

/** ObjectIds arrive as strings over the wire: validate before touching Mongo. */
export function assertObjectId(id: string, what = 'id'): void {
  if (!Types.ObjectId.isValid(id)) throw rpcError(400, `Invalid ${what}`);
}

/**
 * Re-throw an error received from another service. Errors from a downstream
 * RpcException arrive as plain { statusCode, message } objects.
 */
export function rethrowRpc(err: any, service: string): never {
  if (err && typeof err.statusCode === 'number') throw new RpcException(err)
  if (err?.name === 'TimeoutError') throw rpcError(504, `${service} timed out`)
  throw rpcError(503, `${service} is unavailable`)
}

/** statusCode/message of an RpcException thrown by rpcError/rethrowRpc (500 for anything else). */
export function rpcInfo(err: any): { statusCode: number; message: string } {
  const body = typeof err?.getError === 'function' ? err.getError() : undefined
  if (body && typeof body.statusCode === 'number') return body
  return { statusCode: 500, message: err?.message ?? 'Unexpected error' }
}
