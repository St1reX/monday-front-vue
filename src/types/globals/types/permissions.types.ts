import type { AccessLevel } from '@/constants/accessLevels'

export type PermissionModule = {
  id: number
  slug: string
  name: string
  description: string | null
  sortOrder: number
  active: boolean
  createdAt: string
  updatedAt: string
}

export type PermissionDepartment = {
  id: number
  slug: string
  name: string
  color: string | null
}

export type PermissionDepartmentAccess = {
  id: number
  name: string
}

export type PermissionModuleAccess = {
  id: number
  name: string
  accessLevel: AccessLevel
}

export type PermissionRoleSummary = {
  id: number
  slug: string
  name: string
}

export type PermissionRole = PermissionRoleSummary & {
  description: string | null
  moduleAccesses: PermissionModuleAccess[]
  createdAt: string
  updatedAt: string
}

export type PermissionUser = {
  id: number
  username: string
  avatar: string | null
  createdAt: string
  role: PermissionRoleSummary | null
  departmentAccesses: PermissionDepartmentAccess[]
}

export type PermissionAccessOptions = {
  departments: PermissionDepartment[]
  modules: PermissionModule[]
  roles: PermissionRoleSummary[]
}

export type PermissionRoleInput = {
  slug: string
  name: string
  description?: string | null
  moduleAccesses: { moduleId: number; accessLevel: AccessLevel }[]
}

export type PermissionUserInput = {
  username: string
  roleId: number
  departmentAccesses: { departmentId: number }[]
}

export type CreatePermissionUserInput = PermissionUserInput & {
  password: string
}
