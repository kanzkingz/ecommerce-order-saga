import { ExecutionContext, SetMetadata, createParamDecorator } from '@nestjs/common'
import type { JwtPayload, Role } from '@shop/shared'

import { IS_PUBLIC, ROLES } from '../constants'

/** Skip the global JWT guard. */
export const Public = () => SetMetadata(IS_PUBLIC, true)

/** Require one of these roles. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles)

/** The verified JWT payload. */
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): JwtPayload => ctx.switchToHttp().getRequest().user,
)
