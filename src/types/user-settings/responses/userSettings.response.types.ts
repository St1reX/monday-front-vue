import type { AppUser } from '@/types/globals/types/appUser.types'

export type UserSettingsResponse = Record<string, string | null>

export type UserSettingResponse = {
  key: string
  value: string | null
}

export type ChangePasswordResponse = {
  success: true
}

export type UploadAvatarResponse = {
  avatarUrl: string
  user?: AppUser
}
