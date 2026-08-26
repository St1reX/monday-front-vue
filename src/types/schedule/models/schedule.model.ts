export type ScheduleDepartment = {
  id: number
  slug: string
  name: string
  shortcut: string | null
}

export type ScheduleEntry = {
  id: number
  departmentId: number
  departmentSlug: string
  departmentName: string
  workDate: string
  machineName: string
  personName: string
  timeMinutes: number
  start: string
  end: string
  createdAt: string
  updatedAt: string
}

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

export type ScheduleEntryFormValues = {
  id?: number
  departmentSlug: string
  workDate: string
  machineName: string
  personName: string
  time: string
}
