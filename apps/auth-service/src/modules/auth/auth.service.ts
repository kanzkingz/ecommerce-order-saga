import { Injectable, Logger, OnModuleInit } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { InjectModel } from '@nestjs/mongoose'
import * as bcrypt from 'bcryptjs'
import { Model, Types } from 'mongoose'
import { ALL_ROLES } from '@shop/shared'
import type {
  AuthResult,
  JwtPayload,
  ListUsersQuery,
  LoginPayload,
  Paginated,
  RegisterPayload,
  Role,
  SetRolesPayload,
  UpdateProfilePayload,
  UserDto,
} from '@shop/shared'

import { escapeRegex, toPage } from '../../utils/pagination'
import { assertObjectId, rpcError } from '../../utils/rpc-error'
import { User, UserDocument, toUserDto } from '../user/user.schema'

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name)

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    await this.migrateRoles()
    const { email, password } = this.config.getOrThrow('admin')
    if (!email || !password) return
    const exists = await this.userModel.exists({ email: email.toLowerCase() })
    if (exists) return
    await this.userModel.create({
      email,
      name: 'Admin',
      roles: ['admin', 'user'],
      passwordHash: await this.hash(password),
    })
    this.logger.log(`Seeded admin ${email}`)
  }

  async register({ email, password, name }: RegisterPayload): Promise<AuthResult> {
    if (await this.userModel.exists({ email: email.toLowerCase() })) {
      throw rpcError(409, 'Email is already registered')
    }
    try {
      const user = await this.userModel.create({
        email,
        name,
        passwordHash: await this.hash(password),
      })
      return this.issue(user)
    } catch (e: any) {
      // race between exists() and create(): unique index wins
      if (e?.code === 11000) throw rpcError(409, 'Email is already registered')
      throw e
    }
  }

  async login({ email, password }: LoginPayload): Promise<AuthResult> {
    const user = await this.userModel.findOne({ email: email.toLowerCase() })
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw rpcError(401, 'Invalid email or password')
    }
    return this.issue(user)
  }

  async profile(userId: string): Promise<UserDto> {
    assertObjectId(userId, 'user id')
    const user = await this.userModel.findById(userId)
    if (!user) throw rpcError(404, 'User not found')
    return toUserDto(user)
  }

  async listUsers(query: ListUsersQuery): Promise<Paginated<UserDto>> {
    const { page, limit, skip } = toPage(query)
    const q = query.search?.trim()
    const filter = q
      ? { $or: [{ email: new RegExp(escapeRegex(q), 'i') }, { name: new RegExp(escapeRegex(q), 'i') }] }
      : {}
    const [users, total] = await Promise.all([
      this.userModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      this.userModel.countDocuments(filter),
    ])
    return { items: users.map(toUserDto), total, page, limit }
  }

  async findUsers(ids: string[]): Promise<UserDto[]> {
    const valid = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id))
    // name/email only are needed by callers: skip the avatar data URL
    const users = await this.userModel.find({ _id: { $in: valid } }).select('-avatar')
    return users.map(toUserDto)
  }

  /** Edit own profile. Only the fields sent change; email stays unique (409). */
  async updateProfile({ userId, ...fields }: UpdateProfilePayload): Promise<UserDto> {
    assertObjectId(userId, 'user id')
    const set = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined))
    if ('email' in set) {
      set.email = String(set.email).toLowerCase()
      if (await this.userModel.exists({ email: set.email, _id: { $ne: userId } })) {
        throw rpcError(409, 'Email is already registered')
      }
    }
    try {
      const user = await this.userModel.findByIdAndUpdate(userId, { $set: set }, { new: true, runValidators: true })
      if (!user) throw rpcError(404, 'User not found')
      return toUserDto(user)
    } catch (e: any) {
      if (e?.code === 11000) throw rpcError(409, 'Email is already registered')
      throw e
    }
  }

  /** Replace a user's roles. An admin can't drop their own admin role (avoids locking everyone out). */
  async setRoles({ userId, roles, actorId }: SetRolesPayload): Promise<UserDto> {
    assertObjectId(userId, 'user id')
    const next = [...new Set(roles)] as Role[]
    if (!next.length) throw rpcError(400, 'A user needs at least one role')
    const bad = next.filter((r) => !ALL_ROLES.includes(r))
    if (bad.length) throw rpcError(400, `Unknown role(s): ${bad.join(', ')}`)
    if (userId === actorId && !next.includes('admin')) {
      throw rpcError(400, "You can't remove your own admin role")
    }
    const user = await this.userModel.findByIdAndUpdate(userId, { $set: { roles: next } }, { new: true })
    if (!user) throw rpcError(404, 'User not found')
    return toUserDto(user)
  }

  /** One-off: old docs stored a single `role` string. Native driver so Mongoose strict mode keeps `role`. */
  private async migrateRoles() {
    const res = await this.userModel.collection.updateMany({ roles: { $exists: false } }, [
      { $set: { roles: { $cond: [{ $eq: ['$role', 'admin'] }, ['admin', 'user'], ['user']] } } },
      { $unset: 'role' },
    ])
    if (res.modifiedCount) this.logger.log(`Migrated ${res.modifiedCount} user(s) to roles[]`)
  }

  private hash(password: string) {
    return bcrypt.hash(password, this.config.getOrThrow<number>('authentication.hashSize'))
  }

  private async issue(user: UserDocument): Promise<AuthResult> {
    const payload: JwtPayload = { sub: user._id.toString(), email: user.email, roles: user.roles }
    return { accessToken: await this.jwt.signAsync(payload), user: toUserDto(user) }
  }
}
