export type UpdateDepartmentSettingsInput = {
  notificationRecipientUserId: number | null
  defaultPrintClientId: number | null
  overrideShortageQuantityWithMoq: boolean
  autoCreatePrintJobForShortage: boolean
  cuttingPalletStatusId: number | null
}

export type DepartmentInput = {
  slug: string
  name: string
  shortcut: string | null
  color: string | null
  active: boolean
}
