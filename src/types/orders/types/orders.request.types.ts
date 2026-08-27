export type OrdersQuery = {
  departmentId?: number
  contractorId?: number
  status?: string
  type?: string
  isArchived?: boolean
}

export type OrderInput = {
  departmentId: number
  contractorId?: number | null
  status: string
  type?: string
  name: string | null
  company: string | null
  dateFrom: string | null
  dateTo: string | null
  notes: string | null
}

export type OrderPatchInput = Partial<OrderInput>

