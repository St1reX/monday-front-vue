import { ApiClient } from '@/api/ApiClient'
import type {
  WarehouseOrder,
  WarehouseOrderFilesUploadResponse,
  WarehouseOrderItem,
} from '@/types/warehouse/types/warehouse.response.types'
import type { StatusResponse } from '@/types/statuses/types/statuses.response.types'
import type {
  WarehouseOrderImportRequest,
  WarehouseOrderImportValidation,
} from '@/types/warehouse/types/warehouse.request.types'

export class WarehouseApiClient extends ApiClient {
  getOrders(): Promise<WarehouseOrder[]> {
    return this.get<WarehouseOrder[]>('/warehouse/orders')
  }

  getOrder(id: number): Promise<WarehouseOrder> {
    return this.get<WarehouseOrder>(`/warehouse/orders/${id}`)
  }

  getOrderStatuses(): Promise<StatusResponse[]> {
    return this.get<StatusResponse[]>('/warehouse/orders/statuses')
  }

  getItemStatuses(): Promise<StatusResponse[]> {
    return this.get<StatusResponse[]>('/warehouse/orders/item-statuses')
  }

  patchOrderStatus(id: number, status: string): Promise<WarehouseOrder> {
    return this.patch<WarehouseOrder, { status: string }>(`/warehouse/orders/${id}/status`, {
      status,
    })
  }

  patchItemStatus(
    orderId: number,
    itemId: number,
    input: { status: string; quantity?: number },
  ): Promise<WarehouseOrderItem> {
    return this.patch<WarehouseOrderItem, { status: string; quantity?: number }>(
      `/warehouse/orders/${orderId}/items/${itemId}/status`,
      input,
    )
  }

  archiveOrder(id: number): Promise<WarehouseOrder> {
    return this.post<WarehouseOrder>(`/warehouse/orders/${id}/archive`)
  }

  restoreOrder(id: number): Promise<WarehouseOrder> {
    return this.post<WarehouseOrder>(`/warehouse/orders/${id}/restore`)
  }

  uploadOrderFiles(id: number, files: File[]): Promise<WarehouseOrderFilesUploadResponse> {
    const formData = new FormData()

    files.forEach((file) => formData.append('files', file))

    return this.post<WarehouseOrderFilesUploadResponse, FormData>(
      `/warehouse/orders/${id}/files`,
      formData,
    )
  }

  async downloadOrderFiles(id: number): Promise<{ blob: Blob; filename: string }> {
    const response = await this.http.get<Blob>(`/warehouse/orders/${id}/files/download`, {
      responseType: 'blob',
    })
    const contentDisposition = response.headers['content-disposition']
    const filename = getDownloadFilename(contentDisposition) ?? `zamowienie-${id}-pliki.zip`

    return { blob: response.data, filename }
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

function getDownloadFilename(contentDisposition: string | undefined): string | null {
  const encodedMatch = contentDisposition?.match(/filename\*=UTF-8''([^;]+)/i)
  if (encodedMatch?.[1]) return decodeURIComponent(encodedMatch[1])

  const match = contentDisposition?.match(/filename="?([^";]+)"?/i)
  return match?.[1] ?? null
}
