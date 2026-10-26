import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import type { ShortageSourceCode } from '@/constants/shortages/shortages.const'

export type PrintJobSkippedReason = 'missing_catalog_product'

export type Shortage = {
  id: number
  departmentId: number
  department: {
    id: number
    slug: string
    name: string
    shortcut: string | null
  }
  productId: number | null
  product: {
    id: number
    skuCode: string
    model: string
    manualDimensions: string | null
    thumbnailPath: string | null
    imagePath: string | null
    assignedToId: number | null
    assignedTo: {
      id: number
      username: string
      avatar: string | null
    } | null
  } | null
  laserId: number | null
  laser: {
    id: number
    name: string
    color: string | null
  } | null
  productName: string | null
  skuCode: string | null
  dimension: string | null
  quantity: number
  reason: string | null
  imagePath: string | null
  source: ShortageSourceCode | null
  timestamp: string | null
  createdBy: number | null
  creatorName: string | null
  finishedByName: string | null
  assignedToId: number | null
  assignedTo: {
    id: number
    username: string
    avatar: string | null
  } | null
  status: StatusResponse
  isArchived: boolean
  cutAt: string | null
  finishedAt: string | null
  archivedAt: string | null
  updatedAt: string
  printJobSkippedReason: PrintJobSkippedReason | null
}
