import type { StatusResponse } from '@/types/statuses/types/statuses.response.types'

export type WarehouseDepartmentProgress = {
  orderId: number
  orderName: string | null
  department: {
    id: number
    slug: string
    name: string
  }
  status: StatusResponse | null
  isReadyForWarehouse: boolean
  itemCount: number
  totalQuantity: number
  completedQuantity: number
}

export type WarehouseLogisticsProgress = {
  total: number
  ready: number
}

export type WarehouseOrder = {
  id: number
  orderNumber: string
  company: string | null
  orderType: 'BULK' | 'SMALL'
  isSmallOrder: boolean
  status: StatusResponse
  dateTo: string | null
  noPallets: boolean
  archivedAt: string | null
  publicShareToken: string
  createdAt: string
  counts: {
    itemCount: number
    totalQuantity: number
    collectedQuantity: number
    readyQuantity: number
    notCollectedQuantity: number
    palletsCount: number
    packagesCount: number
    departmentOrdersCount: number
  }
  departmentProgress: WarehouseDepartmentProgress[]
  palletProgress: WarehouseLogisticsProgress
  packageProgress: WarehouseLogisticsProgress
  items?: WarehouseOrderItem[]
}

export type WarehouseOrderItem = {
  id: number
  warehouseOrderId: number
  productId: number
  product: {
    id: number
    skuCode: string
    model: string
    warehousePosition: string | null
    department: {
      id: number
      slug: string
      name: string
    }
  }
  palletId: number | null
  pallet: { id: number; name: string } | null
  packageId: number | null
  package: { id: number; name: string } | null
  status: StatusResponse
  errorReason: string | null
  quantity: number
  sortOrder: number | null
  createdAt: string
  updatedAt: string
}

export type WarehouseOrderFilesUploadResponse = {
  orderId: number
  files: Array<{
    filePath: string
    originalName: string | null
    mimeType: string | null
  }>
}
