export type UpdateDepartmentSettingsInput = {
  notificationRecipientUserId: number | null
  defaultPrintClientId: number | null
  overrideShortageQuantityWithMoq: boolean
  autoCreatePrintJobForShortage: boolean
}

export type DepartmentInput = {
  slug: string
  name: string
  shortcut: string | null
  color: string | null
  active: boolean
}
