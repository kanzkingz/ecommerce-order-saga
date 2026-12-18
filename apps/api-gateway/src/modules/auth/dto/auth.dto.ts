import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator'

export class RegisterDto {
  /** @example "alice@example.com" */
  @IsEmail()
  email: string

  /** @example "secret123" */
  @IsString()
  @MinLength(6)
  @MaxLength(72)
  password: string

  /** @example "Alice" */
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name: string
}

export class LoginDto {
  /** @example "alice@example.com" */
  @IsEmail()
  email: string

  /** @example "secret123" */
  @IsString()
  @MinLength(1)
  password: string
}

/** Same fields as the CRUD project's profile; empty string clears mobile/location/avatar. */
export class UpdateProfileDto {
  /** @example "Alice" */
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name?: string

  /** @example "alice@example.com" */
  @IsOptional()
  @IsEmail()
  email?: string

  /** @example "+66 81 234 5678" */
  @IsOptional()
  @ValidateIf((o: UpdateProfileDto) => o.mobile !== '')
  @Matches(/^\+?[0-9 ()-]{6,20}$/, { message: 'mobile must be a phone number' })
  mobile?: string

  /** @example "Bangkok, Thailand" */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  location?: string

  /** data:image/... URL, at most ~100 KB; empty string removes it */
  @IsOptional()
  @ValidateIf((o: UpdateProfileDto) => o.avatar !== '')
  @Matches(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, { message: 'avatar must be a PNG, JPEG or WebP data URL' })
  @MaxLength(140_000)
  avatar?: string
}
