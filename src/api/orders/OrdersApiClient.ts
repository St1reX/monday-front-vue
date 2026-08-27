import { ApiClient } from '@/api/ApiClient'
import type { StatusResponse } from '@/types/statuses/types/statuses.response.types'
import type {
  DeleteOrderResult,
  Order,
  OrderContractor,
  OrderItem,
} from '@/types/orders/types/orders.response.types'
import type {
  OrderInput,
  OrderPatchInput,
  OrdersQuery,
} from '@/types/orders/types/orders.request.types'

export class OrdersApiClient extends ApiClient {
  getOrders(query: OrdersQuery = {}): Promise<Order[]> {
    return this.get<Order[]>('/orders', {
      params: query,
    })
  }

  getOrder(id: number): Promise<Order> {
    return this.get<Order>(`/orders/${id}`)
  }

  getStatuses(): Promise<StatusResponse[]> {
    return this.get<StatusResponse[]>('/orders/statuses')
  }

  getItemStatuses(departmentId?: number): Promise<StatusResponse[]> {
    return this.get<StatusResponse[]>('/orders/item-statuses', {
      params: { departmentId },
    })
  }

  getContractors(): Promise<OrderContractor[]> {
    return this.get<OrderContractor[]>('/orders/contractors')
  }

  createOrder(input: OrderInput): Promise<Order> {
    return this.post<Order, OrderInput>('/orders', input)
  }

  patchOrder(id: number, input: OrderPatchInput): Promise<Order> {
    return this.patch<Order, OrderPatchInput>(`/orders/${id}`, input)
  }

  patchOrderFromMenu(id: number, input: Pick<OrderPatchInput, 'dateTo' | 'notes'>): Promise<Order> {
    return this.patch<Order, Pick<OrderPatchInput, 'dateTo' | 'notes'>>(`/orders/${id}/menu`, input)
  }

  deleteOrder(id: number): Promise<DeleteOrderResult> {
    return this.delete<DeleteOrderResult>(`/orders/${id}`)
  }

  deleteOrderPermanently(id: number): Promise<DeleteOrderResult> {
    return this.delete<DeleteOrderResult>(`/orders/${id}/permanent`)
  }

  markReadyForWarehouse(id: number): Promise<Order> {
    return this.post<Order>(`/orders/${id}/ready-for-warehouse`)
  }

  getItems(orderId: number): Promise<OrderItem[]> {
    return this.get<OrderItem[]>(`/orders/${orderId}/items`)
  }
}

export const ordersApiClient = new OrdersApiClient()
