import type { StatusResponse } from '@/types/statuses/types/statuses.response.types'

export type Shortage = {
  id: number
  shortageId: string | null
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
  } | null
  laserId: number | null
  laser: {
    id: number
    name: string
  } | null
  sourceWarehouseOrderId: number | null
  sourceWarehouseOrderItemId: number | null
  productName: string | null
  skuCode: string | null
  dimension: string | null
  quantity: number
  reason: string | null
  imagePath: string | null
  source: string | null
  orderId: string | null
  timestamp: string | null
  createdBy: string | null
  createdByNick: string | null
  status: StatusResponse
  isArchived: boolean
  cutAt: string | null
  finishedAt: string | null
  archivedAt: string | null
  updatedAt: string
}
