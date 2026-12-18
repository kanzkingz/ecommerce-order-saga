import { Body, Controller, Get, HttpCode, Inject, Patch, Post } from '@nestjs/common'
import { ClientProxy } from '@nestjs/microservices'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { AUTH, CLIENTS } from '@shop/shared'
import type { AuthResult, JwtPayload, UserDto } from '@shop/shared'

import { CurrentUser, Public } from '../../decorators/auth.decorator'
import { call } from '../../utils/rpc'
import { LoginDto, RegisterDto, UpdateProfileDto } from './dto/auth.dto'

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  // reads (GET) over TCP, writes (POST/PATCH/DELETE) over RabbitMQ
  constructor(
    @Inject(CLIENTS.AUTH) private readonly authClient: ClientProxy,
    @Inject(CLIENTS.AUTH_RMQ) private readonly authRmq: ClientProxy,
  ) {}

  @Public()
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return call<AuthResult>(this.authRmq, AUTH.REGISTER, dto)
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return call<AuthResult>(this.authRmq, AUTH.LOGIN, dto)
  }

  @ApiBearerAuth()
  @Get('me')
  me(@CurrentUser() user: JwtPayload) {
    return call<UserDto>(this.authClient, AUTH.PROFILE, { userId: user.sub })
  }

  @ApiBearerAuth()
  @Patch('me')
  updateMe(@CurrentUser() user: JwtPayload, @Body() dto: UpdateProfileDto) {
    return call<UserDto>(this.authRmq, AUTH.UPDATE_PROFILE, { ...dto, userId: user.sub })
  }
}
