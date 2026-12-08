import type { PalletType } from '@/constants/pallets/pallets.const'
import type { WarehouseOrderType } from '@/constants/warehouse/warehouseWorkflow.const'

export type MergeWarehouseOrdersRequest = {
  sourceOrderId: number
}

export type WarehouseOrderImportMapping = {
  sheetIndex: number
  dataStartRow: number
  skuColumn: number
  quantityColumn: number
  departmentColumn: number | null
  modelColumn: number | null
}

export type WarehouseOrderImportRequest = {
  contractorId?: number
  orderType: WarehouseOrderType
  dateTo: string
  noContainers?: boolean | null
  invertedPacking?: boolean
  mapping: WarehouseOrderImportMapping
}

export type WarehouseOrderImportIssue = {
  row: number | null
  field: 'file' | 'sku' | 'quantity' | 'department' | 'model'
  message: string
}

export type WarehouseOrderImportValidation = {
  valid: boolean
  itemsCount: number
  resolvedItemsCount: number
  newProducts: Array<{ skuCode: string; model: string; department: string }>
  issues: WarehouseOrderImportIssue[]
}

export type WarehousePalletInput = {
  type: PalletType
  extraWeight?: number | null
  manualWeightKg?: number | null
}

export type WarehousePalletPatchInput = Partial<WarehousePalletInput> & {
  status?: string
}

export type WarehousePackageInput = {
  name?: string
  weightKg?: number | null
}

export type WarehousePackagePatchInput = Omit<Partial<WarehousePackageInput>, 'name'>

export type WarehouseOrderItemInput = {
  productId: number
  quantity: number
  statusCode: 'NOT_COLLECTED' | 'COLLECTED' | 'IN_PRODUCTION' | 'PRODUCTION_READY'
  palletId?: number
  packageId?: number
}

export type WarehouseItemIdInput = {
  itemId: number
}

export type WarehousePalletAssignmentInput = {
  departmentOrderId: number
}

export type WarehouseStartCollectionInput = {
  createSession?: boolean
  noContainers?: boolean
  invertedPacking?: boolean
}

export type WarehouseStartCollectionRequest = Omit<WarehouseStartCollectionInput, 'createSession'> & {
  createSession: boolean
}

export type WarehouseTransportPalletInput = {
  palletId?: number
  manualWeightKg: number
}

export type WarehouseTransportPackageInput = {
  packageId: number
  manualWeightKg: number
}

export type WarehouseMarkReadyForTransportInput = {
  pallets: WarehouseTransportPalletInput[]
  packages: WarehouseTransportPackageInput[]
  printClientId?: number
}

export type WarehouseCollectItemInput = {
  quantity?: number
  palletId?: number
  packageId?: number
}

export type WarehouseSendErrorItemInput = {
  createIfMissing: boolean
}

export type WarehousePalletItemInput = {
  palletId: number
}
