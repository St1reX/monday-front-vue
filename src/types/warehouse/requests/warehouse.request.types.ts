import type { PalletType } from '@/constants/pallets/pallets.const'
import type { WarehouseOrderType } from '@/constants/warehouse/warehouseWorkflow.const'

export type WarehouseOrderImportMapping = {
  sheetIndex: number
  dataStartRow: number
  skuColumn: number
  quantityColumn: number
  departmentColumn: number | null
  modelColumn: number | null
}

export type WarehouseOrderImportRequest = {
  contractorId: number
  orderType: WarehouseOrderType
  dateTo: string | null
  noPallets: boolean
  invertedPacking: boolean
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
  name: string
  type?: PalletType | null
  extraWeight?: number | null
  manualWeightKg?: number | null
}

export type WarehousePalletPatchInput = Omit<Partial<WarehousePalletInput>, 'name'>

export type WarehousePackageInput = {
  name?: string
  weightKg?: number | null
}

export type WarehousePackagePatchInput = Omit<Partial<WarehousePackageInput>, 'name'>
