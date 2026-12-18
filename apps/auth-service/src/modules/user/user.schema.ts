import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument } from 'mongoose'
import { ALL_ROLES } from '@shop/shared'
import type { Role, UserDto } from '@shop/shared'

@Schema({ collection: 'users', timestamps: true })
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string

  @Prop({ required: true })
  passwordHash: string

  @Prop({ required: true, trim: true })
  name: string

  @Prop({ type: [{ type: String, enum: ALL_ROLES }], default: ['user'] })
  roles: Role[]

  @Prop({ trim: true, default: '' })
  mobile: string

  @Prop({ trim: true, default: '' })
  location: string

  @Prop({ default: '' })
  avatar: string

  createdAt: Date
}

export type UserDocument = HydratedDocument<User>
export const UserSchema = SchemaFactory.createForClass(User)

export const toUserDto = (u: UserDocument): UserDto => ({
  id: u._id.toString(),
  email: u.email,
  name: u.name,
  roles: u.roles,
  mobile: u.mobile || undefined,
  location: u.location || undefined,
  avatar: u.avatar || undefined,
  createdAt: u.createdAt?.toISOString(),
})
