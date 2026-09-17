import { ApiClient } from '@/api/ApiClient'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import type {
  DeleteOrderResult,
  Order,
  OrderContractor,
  OrderItem,
  Pallet,
} from '@/types/orders/responses/orders.response.types'
import type {
  OrderItemInput,
  OrderItemPatchInput,
  OrderInput,
  OrderPatchInput,
  OrdersQuery,
  ImportPalletInput,
  PalletItemsInput,
  PalletInput,
  PalletPatchInput,
} from '@/types/orders/requests/orders.request.types'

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

  getItemsBatch(orderIds: number[]): Promise<Record<number, OrderItem[]>> {
    return this.get<Record<number, OrderItem[]>>('/orders/items/batch', {
      params: { orderIds: orderIds.join(',') },
    })
  }

  addItem(orderId: number, input: OrderItemInput): Promise<OrderItem> {
    return this.post<OrderItem, OrderItemInput>(`/orders/${orderId}/items`, input)
  }

  patchItem(orderId: number, itemId: number, input: OrderItemPatchInput): Promise<OrderItem> {
    return this.patch<OrderItem, OrderItemPatchInput>(`/orders/${orderId}/items/${itemId}`, input)
  }

  patchItemStatus(orderId: number, itemId: number, status: string | null, expectedUpdatedAt?: string): Promise<OrderItem> {
    return this.patch<OrderItem, { status: string | null; expectedUpdatedAt?: string }>(`/orders/${orderId}/items/${itemId}/status`, { status, expectedUpdatedAt })
  }

  deleteItem(orderId: number, itemId: number): Promise<DeleteOrderResult> {
    return this.delete<DeleteOrderResult>(`/orders/${orderId}/items/${itemId}`)
  }

  getPallets(orderId: number): Promise<Pallet[]> {
    return this.get<Pallet[]>(`/orders/${orderId}/pallets`)
  }

  getImportablePallets(orderId: number): Promise<Pallet[]> {
    return this.get<Pallet[]>(`/orders/${orderId}/pallets/importable`)
  }

  addPallet(orderId: number, input: PalletInput): Promise<Pallet> {
    return this.post<Pallet, PalletInput>(`/orders/${orderId}/pallets`, input)
  }

  patchPallet(orderId: number, palletId: number, input: PalletPatchInput): Promise<Pallet> {
    return this.patch<Pallet, PalletPatchInput>(`/orders/${orderId}/pallets/${palletId}`, input)
  }

  patchPalletStatus(orderId: number, palletId: number, status: string): Promise<Pallet> {
    return this.patch<Pallet, { status: string }>(`/orders/${orderId}/pallets/${palletId}/status`, { status })
  }

  markPalletReady(orderId: number, palletId: number): Promise<Pallet> {
    return this.post<Pallet>(`/orders/${orderId}/pallets/${palletId}/ready`)
  }

  setPalletItems(orderId: number, palletId: number, itemIds: number[]): Promise<Pallet> {
    return this.put<Pallet, PalletItemsInput>(`/orders/${orderId}/pallets/${palletId}/items`, { itemIds })
  }

  importPallet(orderId: number, palletId: number): Promise<Pallet> {
    return this.post<Pallet, ImportPalletInput>(`/orders/${orderId}/pallets/import`, { palletId })
  }

  deletePallet(orderId: number, palletId: number): Promise<DeleteOrderResult> {
    return this.delete<DeleteOrderResult>(`/orders/${orderId}/pallets/${palletId}`)
  }

  assignItemPallet(orderId: number, itemId: number, palletId: number | null, expectedUpdatedAt?: string): Promise<void> {
    return this.put<void, { palletId: number | null; expectedUpdatedAt?: string }>(`/orders/${orderId}/items/${itemId}/pallet`, { palletId, expectedUpdatedAt })
  }
}

export const ordersApiClient = new OrdersApiClient()
