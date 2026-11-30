import { ApiClient } from '@/api/ApiClient'
import type { DownloadedFile } from '@/api/files/download'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import type {
  DeleteOrderResult,
  AssignOrderItemsMachineResult,
  Order,
  OrderItem,
  CuttingPallet,
  CuttingPalletItemUpdate,
  Pallet,
  PalletOwner,
} from '@/types/orders/responses/orders.response.types'
import type {
  OrderItemPatchInput,
  AssignOrderItemsMachineInput,
  OrdersQuery,
  ImportPalletInput,
  CuttingPalletInput,
  OrderItemCuttingPalletAssignmentInput,
  PalletItemsInput,
  PalletInput,
  PalletPatchInput,
  OrderItemPalletAssignmentInput,
  OrderItemStatusPatchInput,
  OrderMenuPatchInput,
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

  getItemStatuses(departmentId: number): Promise<StatusResponse[]> {
    return this.get<StatusResponse[]>('/orders/item-statuses', {
      params: { departmentId },
    })
  }

  patchOrderFromMenu(
    id: number,
    input: OrderMenuPatchInput,
  ): Promise<Order> {
    return this.patch<Order, OrderMenuPatchInput>(`/orders/${id}/menu`, input)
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

  assignMachineToUnassignedItems(orderId: number, input: AssignOrderItemsMachineInput): Promise<AssignOrderItemsMachineResult> {
    return this.post<AssignOrderItemsMachineResult, AssignOrderItemsMachineInput>(`/orders/${orderId}/items/assign-machine`, input)
  }

  patchItem(orderId: number, itemId: number, input: OrderItemPatchInput): Promise<OrderItem> {
    return this.patch<OrderItem, OrderItemPatchInput>(`/orders/${orderId}/items/${itemId}`, input)
  }

  patchItemStatus(orderId: number, itemId: number, status: string | null, expectedUpdatedAt?: string): Promise<OrderItem> {
    return this.patch<OrderItem, OrderItemStatusPatchInput>(
      `/orders/${orderId}/items/${itemId}/status`,
      { status, expectedUpdatedAt },
    )
  }

  getPallets(orderId: number): Promise<Pallet[]> {
    return this.get<Pallet[]>(`/orders/${orderId}/pallets`)
  }

  getImportablePallets(orderId: number): Promise<Pallet[]> {
    return this.get<Pallet[]>(`/orders/${orderId}/pallets/importable`)
  }

  getPalletOwners(orderId: number): Promise<PalletOwner[]> {
    return this.get<PalletOwner[]>(`/orders/${orderId}/pallets/owners`)
  }

  addPallet(orderId: number, input: PalletInput): Promise<Pallet> {
    return this.post<Pallet, PalletInput>(`/orders/${orderId}/pallets`, input)
  }

  patchPallet(orderId: number, palletId: number, input: PalletPatchInput): Promise<Pallet> {
    return this.patch<Pallet, PalletPatchInput>(`/orders/${orderId}/pallets/${palletId}`, input)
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
    return this.put<void, OrderItemPalletAssignmentInput>(
      `/orders/${orderId}/items/${itemId}/pallet`,
      { palletId, expectedUpdatedAt },
    )
  }

  getCuttingPallets(orderId: number): Promise<CuttingPallet[]> {
    return this.get<CuttingPallet[]>(`/orders/${orderId}/cutting-pallets`)
  }

  downloadOrderProductFilesArchive(orderId: number): Promise<DownloadedFile | null> {
    return this.downloadOrNull(`/orders/${orderId}/files/download`, `zamowienie-${orderId}.zip`)
  }

  createCuttingPallet(orderId: number, input: CuttingPalletInput): Promise<CuttingPallet> {
    return this.post<CuttingPallet, CuttingPalletInput>(`/orders/${orderId}/cutting-pallets`, input)
  }

  deleteCuttingPallet(orderId: number, cuttingPalletId: number): Promise<void> {
    return this.delete<void>(`/orders/${orderId}/cutting-pallets/${cuttingPalletId}`)
  }

  assignItemCuttingPallet(
    orderId: number,
    itemId: number,
    cuttingPalletId: number | null,
    expectedUpdatedAt?: string,
  ): Promise<CuttingPalletItemUpdate> {
    return this.put<CuttingPalletItemUpdate, OrderItemCuttingPalletAssignmentInput>(
      `/orders/${orderId}/items/${itemId}/cutting-pallet`,
      { cuttingPalletId, expectedUpdatedAt },
    )
  }
}

export const ordersApiClient = new OrdersApiClient()
