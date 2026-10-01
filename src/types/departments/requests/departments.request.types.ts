export type UpdateDepartmentSettingsInput = {
  supervisorUserId: number | null
  defaultPrintClientId: number | null
  overrideShortageQuantityWithMoq: boolean
  autoCreatePrintJobForShortage: boolean
}
