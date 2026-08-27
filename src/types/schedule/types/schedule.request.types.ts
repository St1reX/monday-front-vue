export type ScheduleEntryInput = {
  departmentSlug: string
  workDate: string
  machineName: string
  personName: string
  timeMinutes: number
}

export type ScheduleEntryPatchInput = Partial<ScheduleEntryInput>

export type ScheduleEntriesQuery = {
  departmentSlug?: string
  from?: string
  to?: string
}
