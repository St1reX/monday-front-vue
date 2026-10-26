export type UpdateDepartmentSettingsInput = {
  notificationRecipientUserId: number | null
  defaultPrintClientId: number | null
  overrideShortageQuantityWithMoq: boolean
  autoCreatePrintJobForShortage: boolean
}
