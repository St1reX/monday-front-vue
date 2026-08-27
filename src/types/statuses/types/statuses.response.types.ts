export type StatusResponse = {
  id: number
  scope: string
  code: string
  label: string
  color: string | null
  icon: string | null
  sortOrder: number
  isDefault: boolean
  isTerminal: boolean
  active: boolean
  departmentId: number | null
  createdAt: string
  updatedAt: string
}

