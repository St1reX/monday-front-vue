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
}

export type PermissionUserAccess = {
  id: number
  name: string
  accessLevel: AccessLevel
}

export type PermissionUser = {
  id: number
  username: string
  avatar: string | null
  createdAt: string
  departmentAccesses: PermissionUserAccess[]
  moduleAccesses: PermissionUserAccess[]
}

export type PermissionAccessOptions = {
  departments: PermissionDepartment[]
  modules: PermissionModule[]
}

export type PermissionUserInput = {
  username: string
  departmentAccesses: { departmentId: number; accessLevel: AccessLevel }[]
  moduleAccesses: { moduleId: number; accessLevel: AccessLevel }[]
}

export type CreatePermissionUserInput = PermissionUserInput & { password: string }
