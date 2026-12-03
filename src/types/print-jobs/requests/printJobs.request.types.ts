import type { PrintSize, PrintJobStatusCode } from '@/constants/print-jobs/printJobs.const'

export type CreatePrintClientInput = {
  name?: string
  productionSiteId?: number
  warehouseId?: number
}

export type UpdatePrintJobStatusInput = {
  status: PrintJobStatusCode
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
  printSize: PrintSize
  skuCode?: string
  productName?: string
  file?: File | null
}
