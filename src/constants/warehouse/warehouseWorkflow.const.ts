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
  error: 'ERROR',
} as const
