import { User, UserSchema } from './modules/user/user.schema'

export const mongooseModels = [{ name: User.name, schema: UserSchema }]
