import { ApiClient } from '@/api/ApiClient'
import type {
  CreatePermissionUserInput,
  PermissionAccessOptions,
  PermissionUser,
  PermissionUserInput,
} from '@/types/globals/types/permissions.types'

export class PermissionsApiClient extends ApiClient {
  getAccessOptions(): Promise<PermissionAccessOptions> {
    return this.get<PermissionAccessOptions>('/permissions/access-options')
  }

  getUsers(): Promise<PermissionUser[]> {
    return this.get<PermissionUser[]>('/permissions/users')
  }

  createUser(input: CreatePermissionUserInput): Promise<PermissionUser> {
    return this.post<PermissionUser, CreatePermissionUserInput>('/permissions/users', input)
  }

  updateUser(id: number, input: PermissionUserInput): Promise<PermissionUser> {
    return this.patch<PermissionUser, PermissionUserInput>(`/permissions/users/${id}`, input)
  }

  updatePassword(id: number, password: string): Promise<{ success: true }> {
    return this.patch<{ success: true }, { password: string }>(
      `/permissions/users/${id}/password`,
      { password },
    )
  }

  deleteUser(id: number): Promise<{ message: string }> {
    return this.delete<{ message: string }>(`/permissions/users/${id}`)
  }
}

export const permissionsApiClient = new PermissionsApiClient()
