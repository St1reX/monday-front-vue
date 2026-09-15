import { ApiClient } from '@/api/ApiClient'
import type { WarehouseOrder } from '@/types/warehouse/types/warehouse.response.types'
import type {
  WarehouseOrderImportRequest,
  WarehouseOrderImportValidation,
} from '@/types/warehouse/types/warehouse.request.types'

export class WarehouseApiClient extends ApiClient {
  getOrders(): Promise<WarehouseOrder[]> {
    return this.get<WarehouseOrder[]>('/warehouse/orders')
  }

  validateImport(
    file: File,
    input: WarehouseOrderImportRequest,
  ): Promise<WarehouseOrderImportValidation> {
    return this.post<WarehouseOrderImportValidation, FormData>(
      '/warehouse/orders/import/validate',
      toImportFormData(file, input),
    )
  }

  createOrderFromImport(file: File, input: WarehouseOrderImportRequest): Promise<WarehouseOrder> {
    return this.post<WarehouseOrder, FormData>(
      '/warehouse/orders/import',
      toImportFormData(file, input),
    )
  }
}

export const warehouseApiClient = new WarehouseApiClient()

function toImportFormData(file: File, input: WarehouseOrderImportRequest): FormData {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('import', JSON.stringify(input))

  return formData
}
