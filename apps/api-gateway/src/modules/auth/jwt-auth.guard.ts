import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { JwtService } from '@nestjs/jwt'
import { ClientProxy } from '@nestjs/microservices'
import { AUTH, CLIENTS } from '@shop/shared'
import type { JwtPayload, Role, UserDto } from '@shop/shared'

import { IS_PUBLIC, ROLES } from '../../constants'
import { call } from '../../utils/rpc'

/** Global guard: every route needs a valid Bearer token unless marked @Public(). */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    @Inject(CLIENTS.AUTH) private readonly authClient: ClientProxy,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()]
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true

    const req = ctx.switchToHttp().getRequest()
    const [type, token] = (req.headers.authorization ?? '').split(' ')
    if (type !== 'Bearer' || !token) throw new UnauthorizedException('Missing bearer token')
    try {
      req.user = await this.jwt.verifyAsync<JwtPayload>(token)
    } catch {
      throw new UnauthorizedException('Invalid or expired token')
    }

    // Role checks use the user's current roles, not the token's copy,
    // so a revoked role takes effect at once instead of when the JWT expires.
    const required = this.reflector.getAllAndOverride<Role[]>(ROLES, targets)
    if (!required?.length) return true
    const user = await call<UserDto>(this.authClient, AUTH.PROFILE, { userId: req.user.sub }).catch((e) => {
      // token for a user that no longer exists: treat as signed out
      if (e?.statusCode === 404) throw new UnauthorizedException('User no longer exists')
      throw e
    })
    req.user.roles = user.roles
    if (!required.some((r) => user.roles.includes(r))) {
      throw new ForbiddenException('Insufficient role')
    }
    return true
  }
}
