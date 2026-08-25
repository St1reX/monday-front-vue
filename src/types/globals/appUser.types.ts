import type { AccessLevel } from '@/constants/accessLevels'
import type { AllDepartments, DepartmentSlug } from '@/constants/departments'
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
  departmentId: number | null
  departmentSlug: DepartmentSlug | null
  departmentName: string | null
  scopeKey: string
  accessLevel: AccessLevel
}

export type AppUserAccess = {
  departments: DepartmentAccess[]
  modules: ModuleAccess[]
}

export type AppUser = {
  id: number
  username: string
  department: DepartmentSlug | AllDepartments | null
  avatar: string | null
  access: AppUserAccess
}
