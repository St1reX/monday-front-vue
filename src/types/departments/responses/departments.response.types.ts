export type DepartmentResponse = {
  id: number
  slug: string
  name: string
  shortcut: string | null
  active: boolean
  createdAt: string
  updatedAt: string
}

export type DepartmentSupervisor = {
  id: number
  username: string
}

export type DepartmentPrintClient = {
  id: number
  name: string
}

export type DepartmentSettings = {
  id: number
  slug: string
  name: string
  shortcut: string | null
  active: boolean
  supervisorUserId: number | null
  supervisor: DepartmentSupervisor | null
  defaultPrintClientId: number | null
  defaultPrintClient: DepartmentPrintClient | null
  overrideShortageQuantityWithMoq: boolean
  autoCreatePrintJobForShortage: boolean
  updatedAt: string
}

export type DepartmentSettingsOptions = {
  departments: DepartmentSettings[]
  supervisors: DepartmentSupervisor[]
  printClients: DepartmentPrintClient[]
}
