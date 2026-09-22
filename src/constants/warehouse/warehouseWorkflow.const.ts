export const warehouseOrderStatusCodes = {
  new: 'NEW',
  readyForCollection: 'READY_FOR_COLLECTION',
  collecting: 'COLLECTING',
  inProductionShortages: 'IN_PRODUCTION_SHORTAGES',
  waitingForTransport: 'WAITING_FOR_TRANSPORT',
  shipped: 'SHIPPED',
} as const

export const warehouseItemStatusCodes = {
  notCollected: 'NOT_COLLECTED',
  collected: 'COLLECTED',
  inProduction: 'IN_PRODUCTION',
  productionReady: 'PRODUCTION_READY',
  error: 'ERROR',
} as const

export const warehouseOrderTypes = {
  bulk: 'BULK',
  small: 'SMALL',
  internal: 'INTERNAL',
} as const

export const warehouseOrderTypeLabels = {
  [warehouseOrderTypes.bulk]: 'Standardowe',
  [warehouseOrderTypes.small]: 'Małe',
  [warehouseOrderTypes.internal]: 'Wewnętrzne',
} as const

export const publicWarehouseItemReadiness = {
  ready: 'ready',
  production: 'production',
} as const

export type WarehouseOrderType = (typeof warehouseOrderTypes)[keyof typeof warehouseOrderTypes]
export type PublicWarehouseItemReadiness =
  (typeof publicWarehouseItemReadiness)[keyof typeof publicWarehouseItemReadiness]

export function warehouseOrderUsesPackages(orderType: WarehouseOrderType): boolean {
  return orderType === warehouseOrderTypes.small
}

export function warehouseOrderUsesPallets(orderType: WarehouseOrderType): boolean {
  return orderType === warehouseOrderTypes.bulk
}

export function warehouseOrderTypeLabel(orderType: WarehouseOrderType): string {
  return warehouseOrderTypeLabels[orderType]
}
