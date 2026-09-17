import { ApiClient } from '@/api/ApiClient'
import type { PublicWarehouseOrder } from '@/types/warehouse/responses/warehousePublic.response.types'

export class WarehousePublicApiClient extends ApiClient {
  getOrder(publicToken: string): Promise<PublicWarehouseOrder> {
    return this.get<PublicWarehouseOrder>(
      `/warehouse/public/orders/${encodeURIComponent(publicToken)}`,
      { redirectOnUnauthorized: false, showErrorToast: false },
    )
  }
}

export const warehousePublicApiClient = new WarehousePublicApiClient()
