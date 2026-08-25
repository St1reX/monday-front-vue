import type { AppUser } from '@/types/globals/appUser.types'

export type AuthUserResponse = {
  user: AppUser
}

export type AuthCurrentUserResponse = {
  user: AppUser | null
}

export type AuthSuccessResponse = {
  success: true
}
