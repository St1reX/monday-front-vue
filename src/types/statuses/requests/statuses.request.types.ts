import type { EditableStatusScope } from '@/constants/statuses/statuses.const'

export type { EditableStatusScope } from '@/constants/statuses/statuses.const'

export type StatusBusinessRolesInput = {
  isCutStatus: boolean
  isTerminal: boolean
  isArchiveStatus: boolean
}

export type CreateEditableStatusInput = StatusBusinessRolesInput & {
  scope: EditableStatusScope
  departmentId: number | null
  label: string
  color: string | null
  sortOrder: number
  active: boolean
}

export type UpdateEditableStatusInput = StatusBusinessRolesInput & {
  label: string
  color: string | null
  sortOrder: number
  active: boolean
}

export type GetStatusesQuery = {
  scope?: string
  departmentId?: number | null
  active?: boolean
}
