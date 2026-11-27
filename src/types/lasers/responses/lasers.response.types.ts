import type { LocationResponse } from '@/types/locations/responses/locations.response.types'

export type Laser = {
  id: number
  name: string
  productionSiteId: number | null
  productionSite: LocationResponse | null
  description: string | null
  color: string | null
  active: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export type { LaserQueueItemSource }

export type LaserQueueProduct = {
  id: number | null
  skuCode: string | null
  model: string | null
  manualDimensions: string | null
  thumbnailPath: string | null
  imagePath: string | null
  dxfFiles: Array<{
    id: number
    filePath: string
    originalName: string | null
    createdAt: string
  }>
  manufacturingFiles: Array<{
    id: number
    filePath: string
    originalName: string | null
    createdAt: string
  }>
  productionElements: Array<{
    id: number
    name: string
    quantityPerProduct: number
    dxfFilePath: string | null
  }>
}

export type LaserQueueItem = {
  id: number
  source: LaserQueueItemSource
  product: LaserQueueProduct
  department: {
    id: number
    slug: string
    name: string
    shortcut: string | null
    color: string | null
  }
  quantity: number
  laserId: number | null
  order: {
    id: number | null
    name: string | null
    dateTo: string | null
  }
  warehouseOrder: {
    id: number
    orderNumber: string
    company: string | null
    dateTo: string | null
  } | null
  sourceWarehouseOrderItemId: number | null
  cutAt: string | null
  updatedAt: string
}
import type { LaserQueueItemSource } from '@/constants/lasers/lasers.const'
