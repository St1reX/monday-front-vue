export type CreatePrintClientInput = {
  name?: string
  productionSiteId?: number
  warehouseId?: number
}

export type UpdatePrintJobStatusInput = {
  status: 'PENDING' | 'CLAIMED' | 'COMPLETED' | 'FAILED'
}

export type PrintJobsQuery = {
  clientId?: number
  page: number
  pageSize: number
}

export type CreatePrintJobInput = {
  printClientId: number
  quantity: number
  isColor: boolean
  printSize: 'small' | 'medium' | 'large'
  skuCode?: string
  productName?: string
  file?: File | null
}
