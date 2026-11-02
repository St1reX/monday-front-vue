import type { AppUser } from '@/types/globals/types/appUser.types'

export type OnlineUserResponse = {
  id: number
  username: string
  connectionsCount: number
}

export type AuthUserResponse = {
  user: AppUser
}

export type AuthCurrentUserResponse = {
  user: AppUser | null
}

export type AuthSuccessResponse = {
  success: true
}
