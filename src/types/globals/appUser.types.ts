export type AccessLevel = 'read' | 'write' | 'manage'

export type DepartmentAccess = {
  departmentId: number
  departmentSlug: string
  departmentName: string
  accessLevel: AccessLevel
}

export type ModuleAccess = {
  moduleId: number
  moduleSlug: string
  moduleName: string
  departmentId: number | null
  departmentSlug: string | null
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
  department: string | null
  avatar: string | null
  access: AppUserAccess
}
