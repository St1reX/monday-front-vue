import type { AccessLevel } from '@/constants/accessLevels'
import type { DepartmentSlug } from '@/constants/departments'
import type { ModuleSlug } from '@/constants/modules'

export type DepartmentAccess = {
  departmentId: number
  departmentSlug: DepartmentSlug
  departmentName: string
  accessLevel: AccessLevel
}

export type ModuleAccess = {
  moduleId: number
  moduleSlug: ModuleSlug
  moduleName: string
  accessLevel: AccessLevel
}

export type AppUserAccess = {
  departments: DepartmentAccess[]
  modules: ModuleAccess[]
}

export type AppUserRole = {
  id: number
  slug: string
  name: string
}

export type AppUser = {
  id: number
  username: string
  avatar: string | null
  role: AppUserRole | null
  access: AppUserAccess
}
