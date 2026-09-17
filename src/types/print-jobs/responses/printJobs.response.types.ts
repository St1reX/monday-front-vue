import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

export type { PrintSourceKind }

export type PrintDepartment = {
  id: number
  slug: string
  name: string
  active: boolean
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
  department: Pick<PrintDepartment, 'id' | 'slug' | 'name' | 'active'> | null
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
  departmentId: number | null
  departmentSlug: string | null
  departmentName: string | null
  warehouseId: number | null
  warehouseSlug: string | null
  warehouseName: string | null
  printClientId: number | null
  printClientName: string | null
  claimedByClientId: number | null
  claimedByClientName: string | null
  skuCode: string | null
  productName: string | null
  quantity: number | null
  isColor: boolean
  printSize: string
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
import type { PrintSourceKind } from '@/constants/print-jobs/printJobs.const'
