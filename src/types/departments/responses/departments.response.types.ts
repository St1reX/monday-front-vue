export type DepartmentResponse = {
  id: number
  slug: string
  name: string
  shortcut: string | null
  color: string | null
  active: boolean
  autoCreatePrintJobForShortage: boolean
  createdAt: string
  updatedAt: string
}

export type DepartmentNotificationRecipient = {
  id: number
  username: string
}

export type DepartmentPrintClient = {
  id: number
  name: string
}

export type DepartmentCuttingPalletStatus = {
  id: number
  departmentId: number
  code: string
  label: string
}

export type DepartmentSettings = {
  id: number
  slug: string
  name: string
  shortcut: string | null
  color: string | null
  active: boolean
  notificationRecipientUserId: number | null
  notificationRecipient: DepartmentNotificationRecipient | null
  defaultPrintClientId: number | null
  defaultPrintClient: DepartmentPrintClient | null
  overrideShortageQuantityWithMoq: boolean
  autoCreatePrintJobForShortage: boolean
  cuttingPalletStatusId: number | null
  cuttingPalletStatus: Omit<DepartmentCuttingPalletStatus, 'departmentId'> | null
  updatedAt: string
}

export type DepartmentSettingsOptions = {
  departments: DepartmentSettings[]
  notificationRecipients: DepartmentNotificationRecipient[]
  printClients: DepartmentPrintClient[]
  cuttingPalletStatuses: DepartmentCuttingPalletStatus[]
}
