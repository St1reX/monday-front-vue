import type { AccessLevel } from '@/constants/accessLevels'
import type { ModuleSlug } from '@/constants/modules'

export type DepartmentAccess = {
  departmentId: number
  departmentSlug: string
  departmentName: string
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

export type AppUser = {
  id: number
  username: string
  avatar: string | null
  role: {
    id: number
    slug: string
    name: string
  } | null
  access: AppUserAccess
}
