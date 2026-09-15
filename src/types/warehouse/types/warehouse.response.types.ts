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
}
