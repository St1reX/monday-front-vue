import { ApiClient } from '@/api/ApiClient'
import type {
  WarehouseOrder,
  WarehouseOrderFilesUploadResponse,
  WarehouseOrderItem,
  WarehousePackage,
  WarehousePallet,
} from '@/types/warehouse/responses/warehouse.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import type {
  WarehouseOrderImportRequest,
  WarehouseOrderImportValidation,
  WarehousePackageInput,
  WarehousePackagePatchInput,
  WarehousePalletInput,
  WarehousePalletPatchInput,
} from '@/types/warehouse/requests/warehouse.request.types'

export class WarehouseApiClient extends ApiClient {
  getOrders(): Promise<WarehouseOrder[]> {
    return this.get<WarehouseOrder[]>('/warehouse/orders')
  }

  getOrder(id: number): Promise<WarehouseOrder> {
    return this.get<WarehouseOrder>(`/warehouse/orders/${id}`)
  }

  addItem(orderId: number, input: { productId: number; quantity: number }): Promise<WarehouseOrder> {
    return this.post<WarehouseOrder, { productId: number; quantity: number }>(
      `/warehouse/orders/${orderId}/items`,
      input,
    )
  }

  getPallets(orderId: number): Promise<WarehousePallet[]> {
    return this.get<WarehousePallet[]>(`/warehouse/orders/${orderId}/pallets`)
  }

  addPallet(orderId: number, input: WarehousePalletInput): Promise<WarehousePallet> {
    return this.post<WarehousePallet, WarehousePalletInput>(
      `/warehouse/orders/${orderId}/pallets`,
      input,
    )
  }

  patchPallet(
    orderId: number,
    palletId: number,
    input: WarehousePalletPatchInput,
  ): Promise<WarehousePallet> {
    return this.patch<WarehousePallet, WarehousePalletPatchInput>(
      `/warehouse/orders/${orderId}/pallets/${palletId}`,
      input,
    )
  }

  deletePallet(orderId: number, palletId: number): Promise<void> {
    return this.delete<void>(`/warehouse/orders/${orderId}/pallets/${palletId}`)
  }

  addPalletItem(orderId: number, palletId: number, itemId: number): Promise<void> {
    return this.post<void, { itemId: number }>(
      `/warehouse/orders/${orderId}/pallets/${palletId}/items`,
      { itemId },
    )
  }

  removePalletItem(orderId: number, palletId: number, itemId: number): Promise<void> {
    return this.delete<void>(`/warehouse/orders/${orderId}/pallets/${palletId}/items/${itemId}`)
  }

  assignPalletToDepartmentOrder(
    orderId: number,
    palletId: number,
    departmentOrderId: number,
  ): Promise<WarehousePallet> {
    return this.post<WarehousePallet, { departmentOrderId: number }>(
      `/warehouse/orders/${orderId}/pallets/${palletId}/assignments`,
      { departmentOrderId },
    )
  }

  removePalletDepartmentOrderAssignment(
    orderId: number,
    palletId: number,
    departmentOrderId: number,
  ): Promise<WarehousePallet> {
    return this.delete<WarehousePallet>(
      `/warehouse/orders/${orderId}/pallets/${palletId}/assignments/${departmentOrderId}`,
    )
  }

  getPackages(orderId: number): Promise<WarehousePackage[]> {
    return this.get<WarehousePackage[]>(`/warehouse/orders/${orderId}/packages`)
  }

  addPackage(orderId: number, input: WarehousePackageInput): Promise<WarehousePackage> {
    return this.post<WarehousePackage, WarehousePackageInput>(
      `/warehouse/orders/${orderId}/packages`,
      input,
    )
  }

  patchPackage(
    orderId: number,
    packageId: number,
    input: WarehousePackagePatchInput,
  ): Promise<WarehousePackage> {
    return this.patch<WarehousePackage, WarehousePackagePatchInput>(
      `/warehouse/orders/${orderId}/packages/${packageId}`,
      input,
    )
  }

  deletePackage(orderId: number, packageId: number): Promise<void> {
    return this.delete<void>(`/warehouse/orders/${orderId}/packages/${packageId}`)
  }

  addPackageItem(orderId: number, packageId: number, itemId: number): Promise<void> {
    return this.post<void, { itemId: number }>(
      `/warehouse/orders/${orderId}/packages/${packageId}/items`,
      { itemId },
    )
  }

  removePackageItem(orderId: number, packageId: number, itemId: number): Promise<void> {
    return this.delete<void>(`/warehouse/orders/${orderId}/packages/${packageId}/items/${itemId}`)
  }

  generatePackageLabel(orderId: number, packageId: number): Promise<WarehousePackage> {
    return this.post<WarehousePackage>(`/warehouse/orders/${orderId}/packages/${packageId}/label`)
  }

  getPackagePrintClients(orderId: number): Promise<Array<{ id: number; name: string }>> {
    return this.get<Array<{ id: number; name: string }>>(`/warehouse/orders/${orderId}/packages/print-clients`)
  }

  getItemStatuses(): Promise<StatusResponse[]> {
    return this.get<StatusResponse[]>('/warehouse/orders/item-statuses')
  }

  sendToCollection(id: number): Promise<WarehouseOrder> {
    return this.post<WarehouseOrder>(`/warehouse/orders/${id}/send-to-collection`)
  }

  startCollection(
    id: number,
    input: { createSession?: boolean; noPallets?: boolean; invertedPacking?: boolean } = {},
  ): Promise<WarehouseOrder> {
    return this.post<WarehouseOrder, { createSession: boolean; noPallets?: boolean; invertedPacking?: boolean }>(
      `/warehouse/orders/${id}/start-collection`,
      { createSession: input.createSession ?? true, noPallets: input.noPallets, invertedPacking: input.invertedPacking },
    )
  }

  finishCollection(id: number, force = false): Promise<WarehouseOrder> {
    return this.post<WarehouseOrder, { force: boolean }>(`/warehouse/orders/${id}/finish-collection${force ? '/force' : ''}`, { force })
  }

  markReadyForTransport(
    id: number,
    pallets: Array<{ palletId?: number; palletName?: string; manualWeightKg: number }>,
    packages: Array<{ packageId: number; manualWeightKg: number }> = [],
    printClientId?: number,
  ): Promise<WarehouseOrder> {
    return this.post<WarehouseOrder, {
      pallets: Array<{ palletId?: number; palletName?: string; manualWeightKg: number }>
      packages: Array<{ packageId: number; manualWeightKg: number }>
      printClientId?: number
    }>(`/warehouse/orders/${id}/mark-ready-for-transport`, { pallets, packages, printClientId })
  }

  ship(id: number): Promise<WarehouseOrder> {
    return this.post<WarehouseOrder>(`/warehouse/orders/${id}/ship`)
  }

  deleteOrder(id: number): Promise<void> {
    return this.delete<void>(`/warehouse/orders/${id}`)
  }

  collectItem(
    orderId: number,
    itemId: number,
    input: { quantity?: number; palletId?: number; packageId?: number } = {},
  ): Promise<WarehouseOrderItem> {
    return this.post<WarehouseOrderItem, { quantity?: number; palletId?: number; packageId?: number }>(
      `/warehouse/orders/${orderId}/items/${itemId}/collect`,
      input,
    )
  }

  uncollectItem(orderId: number, itemId: number): Promise<WarehouseOrderItem> {
    return this.post<WarehouseOrderItem>(`/warehouse/orders/${orderId}/items/${itemId}/uncollect`)
  }

  deleteItem(orderId: number, itemId: number): Promise<{ message: string }> {
    return this.delete<{ message: string }>(`/warehouse/orders/${orderId}/items/${itemId}`)
  }

  sendErrorItemToDepartment(orderId: number, itemId: number, createIfMissing: boolean): Promise<void> {
    return this.post<void, { createIfMissing: boolean }>(`/warehouse/orders/${orderId}/items/${itemId}/send-to-department`, { createIfMissing })
  }

  addErrorItemToPallet(orderId: number, itemId: number, palletId: number): Promise<WarehouseOrderItem> {
    return this.post<WarehouseOrderItem, { palletId: number }>(`/warehouse/orders/${orderId}/items/${itemId}/add-to-warehouse-pallet`, { palletId })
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
