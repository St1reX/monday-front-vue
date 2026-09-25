import type { Order } from '@/types/orders/responses/orders.response.types'

export function getOrderName(order: Pick<Order, 'id' | 'name'>): string {
  return order.name || `Zamówienie #${order.id}`
}
