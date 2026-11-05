import { ApiClient } from '@/api/ApiClient'
import { ApiError } from '@/api/errors'
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
} from '@/types/auth/requests/auth.request.types'
import type {
  AuthCurrentUserResponse,
  AuthSuccessResponse,
  AuthUserResponse,
  OnlineUserResponse,
} from '@/types/auth/responses/auth.response.types'
import type { AppUser } from '@/types/globals/types/appUser.types'

export class AuthApiClient extends ApiClient {
  getUser(userId: number): Promise<AppUser> {
    return this.get<AppUser>(`/auth/users/${userId}`, { showErrorToast: false })
  }

  getOnlineUsers(): Promise<OnlineUserResponse[]> {
    return this.get<OnlineUserResponse[]>('/auth/users-online', { showErrorToast: false })
  }

  register(input: RegisterInput): Promise<AuthUserResponse> {
    return this.post<AuthUserResponse, RegisterInput>('/auth/register', input)
  }

  login(input: LoginInput): Promise<AuthUserResponse> {
    return this.post<AuthUserResponse, LoginInput>('/auth/login', input)
  }

  changePassword(input: ChangePasswordInput): Promise<AuthSuccessResponse> {
    return this.post<AuthSuccessResponse, ChangePasswordInput>('/auth/change-password', input, {
      redirectOnUnauthorized: false,
      showErrorToast: false,
    })
  }

  logout(): Promise<AuthSuccessResponse> {
    return this.post<AuthSuccessResponse>('/auth/logout', undefined, {
      redirectOnUnauthorized: false,
      showErrorToast: false,
    })
  }

  logoutAll(): Promise<AuthSuccessResponse> {
    return this.post<AuthSuccessResponse>('/auth/logout-all', undefined, {
      showErrorToast: false,
    })
  }

  logoutUser(userId: number): Promise<AuthSuccessResponse> {
    return this.post<AuthSuccessResponse>(`/auth/logout-user/${userId}`, undefined, {
      showErrorToast: false,
    })
  }

  async me(): Promise<AppUser | null> {
    try {
      const response = await this.get<AuthCurrentUserResponse>('/auth/me', {
        redirectOnUnauthorized: false,
        showErrorToast: false,
      })

      return response.user
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === undefined)) {
        return null
      }

      throw error
    }
  }
}

export const authApiClient = new AuthApiClient()
