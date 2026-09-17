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
import type { WarehouseOrderType } from '@/constants/warehouse/warehouseWorkflow.const'
