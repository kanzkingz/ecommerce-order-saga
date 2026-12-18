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
