import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import type { PrintSize, PrintSourceKind } from '@/constants/print-jobs/printJobs.const'

export type { PrintSourceKind }

export type PrintProductionSite = {
  id: number
  slug: string
  name: string
  clientsCount: number
}

export type PrintWarehouse = {
  id: number
  slug: string
  name: string
  shortcut: string | null
  active: boolean
  clientsCount: number
}

export type PrintClient = {
  id: number
  name: string
  apiKey: string
  active: boolean
  productionSite: Pick<PrintProductionSite, 'id' | 'slug' | 'name'> | null
  warehouse: Pick<PrintWarehouse, 'id' | 'slug' | 'name' | 'shortcut' | 'active'> | null
  jobsCount: number
  pendingCount: number
  claimedCount: number
  completedCount: number
  failedCount: number
  createdAt: string
  updatedAt: string
}

export type PrintJob = {
  id: number
  printClientId: number
  printClientName: string
  printClientProductionSiteName: string | null
  printClientWarehouseName: string | null
  skuCode: string | null
  productName: string | null
  quantity: number | null
  isColor: boolean
  printSize: PrintSize
  filePath: string | null
  status: StatusResponse
  claimedAt: string | null
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

export type PrintJobsPage = {
  items: PrintJob[]
  total: number
  page: number
  pageSize: number
  summary: {
    pending: number
    claimed: number
    completedToday: number
  }
}
