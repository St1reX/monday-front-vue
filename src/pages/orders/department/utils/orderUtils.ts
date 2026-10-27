import { warehouseOrderTypes } from '@/constants/warehouse/warehouseWorkflow.const'
import type { Order } from '@/types/orders/responses/orders.response.types'

export function getOrderName(order: Pick<Order, 'id' | 'name'>): string {
  return order.name || `Zamówienie #${order.id}`
}

export function getOrderContractorName(
  order: Pick<Order, 'company' | 'contractor' | 'sourceWarehouseOrderType'>,
): string {
  if (order.sourceWarehouseOrderType === warehouseOrderTypes.internal) {
    return 'Zamówienie Wewnętrzne'
  }

  return order.company || order.contractor?.name || 'Bez kontrahenta'
}
