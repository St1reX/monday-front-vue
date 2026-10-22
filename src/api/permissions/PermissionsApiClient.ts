import { ApiClient } from '@/api/ApiClient'
import type {
  CreatePermissionUserInput,
  PermissionAccessOptions,
  PermissionRole,
  PermissionRoleInput,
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

  getRoles(): Promise<PermissionRole[]> {
    return this.get<PermissionRole[]>('/permissions/roles')
  }

  createRole(input: PermissionRoleInput): Promise<PermissionRole> {
    return this.post<PermissionRole, PermissionRoleInput>('/permissions/roles', input)
  }

  updateRole(id: number, input: Partial<PermissionRoleInput>): Promise<PermissionRole> {
    return this.patch<PermissionRole, Partial<PermissionRoleInput>>(`/permissions/roles/${id}`, input)
  }

  deleteRole(id: number): Promise<{ message: string }> {
    return this.delete<{ message: string }>(`/permissions/roles/${id}`)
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
