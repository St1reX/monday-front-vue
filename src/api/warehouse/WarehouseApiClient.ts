import { ApiClient } from '@/api/ApiClient'
import type { WarehouseOrder } from '@/types/warehouse/types/warehouse.response.types'

export class WarehouseApiClient extends ApiClient {
  getOrders(): Promise<WarehouseOrder[]> {
    return this.get<WarehouseOrder[]>('/warehouse/orders')
  }
}

export const warehouseApiClient = new WarehouseApiClient()
