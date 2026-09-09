export type CreatePrintClientInput = {
  name?: string
  departmentId?: number
  warehouseId?: number
}

export type UpdatePrintJobStatusInput = {
  status: 'PENDING' | 'CLAIMED' | 'COMPLETED' | 'FAILED'
}
