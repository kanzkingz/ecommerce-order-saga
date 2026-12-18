import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'
import { AUTH } from '@shop/shared'
import type { ListUsersQuery, LoginPayload, RegisterPayload, SetRolesPayload, UpdateProfilePayload } from '@shop/shared'

import { AuthService } from './auth.service'

@Controller()
export class AuthMicroservice {
  constructor(private readonly authService: AuthService) {}

  @MessagePattern(AUTH.REGISTER)
  register(@Payload() payload: RegisterPayload) {
    return this.authService.register(payload)
  }

  @MessagePattern(AUTH.LOGIN)
  login(@Payload() payload: LoginPayload) {
    return this.authService.login(payload)
  }

  @MessagePattern(AUTH.PROFILE)
  profile(@Payload() payload: { userId: string }) {
    return this.authService.profile(payload.userId)
  }

  @MessagePattern(AUTH.LIST_USERS)
  listUsers(@Payload() query: ListUsersQuery) {
    return this.authService.listUsers(query)
  }

  @MessagePattern(AUTH.FIND_USERS)
  findUsers(@Payload() payload: { ids: string[] }) {
    return this.authService.findUsers(payload.ids ?? [])
  }

  @MessagePattern(AUTH.SET_ROLES)
  setRoles(@Payload() payload: SetRolesPayload) {
    return this.authService.setRoles(payload)
  }

  @MessagePattern(AUTH.UPDATE_PROFILE)
  updateProfile(@Payload() payload: UpdateProfilePayload) {
    return this.authService.updateProfile(payload)
  }
}
