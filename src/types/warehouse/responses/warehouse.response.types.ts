import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import type { WarehouseOrderType } from '@/constants/warehouse/warehouseWorkflow.const'
import type { OrderContractorCourier } from '@/constants/contractors/contractorCouriers.const'

export type WarehouseDepartmentProgress = {
  orderId: number
  orderName: string | null
  department: {
    id: number
    slug: string
    name: string
    color: string | null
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

export type WarehouseOrderMergeResponse = WarehouseOrder & {
  filesError: string | null
}

export type FinishWarehouseCollectionResponse = WarehouseOrder & {
  pwpError?: string
}

export type WarehouseOrder = {
  id: number
  orderNumber: string
  contractorId: number | null
  company: string | null
  orderType: WarehouseOrderType
  isSmallOrder: boolean
  isInternalOrder: boolean
  status: StatusResponse
  distributedAt: string | null
  packingStartedAt: string | null
  readyAt: string | null
  dateTo: string | null
  noContainers: boolean | null
  invertedPacking: boolean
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
  allDepartmentOrdersReady: boolean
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
  departmentPallets: Array<{ id: number; name: string }>
  packageId: number | null
  package: { id: number; name: string } | null
  status: StatusResponse
  errorReason: string | null
  departmentOrder: {
    id: number
    name: string | null
    departmentName: string
    itemCount: number
  } | null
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

export type WarehouseContainerItem = {
  id: number
  sourceType: 'warehouse' | 'order'
  productId: number | null
  sourceWarehouseOrderItemId: number | null
  skuCode?: string | null
  model?: string | null
  quantity: number
  totalWeightKg?: number
  status: StatusResponse | null
  product?: { skuCode: string; model: string; warehousePosition: string | null } | null
}

export type WarehousePallet = {
  id: number
  name: string
  type: 'EuPaleta' | 'Skrzynia' | null
  extraWeight: number | null
  manualWeightKg: number | null
  ready: boolean
  locked: boolean
  status: StatusResponse
  assignments: Array<{
    orderId: number
    assignedAt: string
    assignedBy: { id: number; username: string } | null
  }>
  items: WarehouseContainerItem[]
  availableItems: WarehouseContainerItem[]
  summary: {
    itemCount: number
    quantity: number
    productsWeightKg: number
    manualWeightKg: number | null
    totalWeightKg: number
    isManualWeight: boolean
  }
}

export type WarehousePackage = {
  id: number
  name: string
  weightKg: number | null
  manualWeightKg: number | null
  labelPath: string | null
  labelProvider: OrderContractorCourier | null
  trackingNumber: string | null
  pickedUpByCarrierAt: string | null
  errors: string[]
  ready: boolean
  status: StatusResponse
  items: WarehouseContainerItem[]
  availableItems: WarehouseContainerItem[]
  summary: {
    itemCount: number
    quantity: number
    productsWeightKg: number
    manualWeightKg: number | null
    totalWeightKg: number
    isManualWeight: boolean
  }
}

export type WarehousePackageLabelPrintResponse = {
  package: WarehousePackage
  printJobId: number
}
