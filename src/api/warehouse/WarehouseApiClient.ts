import { ApiClient } from '@/api/ApiClient'
import type { DownloadedFile } from '@/api/files/download'
import type {
  FinishWarehouseCollectionResponse,
  WarehouseOrder,
  WarehouseOrderMergeResponse,
  WarehouseOrderFilesUploadResponse,
  WarehouseOrderItem,
  WarehousePackage,
  WarehousePackageLabelPrintResponse,
  WarehousePallet,
} from '@/types/warehouse/responses/warehouse.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import type {
  WarehouseOrderImportRequest,
  MergeWarehouseOrdersRequest,
  WarehouseOrderImportValidation,
  WarehouseOrderItemInput,
  WarehouseItemIdInput,
  WarehousePalletAssignmentInput,
  WarehousePalletItemInput,
  WarehouseStartCollectionInput,
  WarehouseStartCollectionRequest,
  WarehouseMarkReadyForTransportInput,
  WarehouseTransportPackageInput,
  WarehouseTransportPalletInput,
  WarehouseCollectItemInput,
  WarehouseSendErrorItemInput,
  WarehousePackageInput,
  WarehousePackagePatchInput,
  WarehousePalletInput,
  WarehousePalletPatchInput,
} from '@/types/warehouse/requests/warehouse.request.types'

export class WarehouseApiClient extends ApiClient {
  getOrders(isArchived = false): Promise<WarehouseOrder[]> {
    return this.get<WarehouseOrder[]>('/warehouse/orders', { params: { isArchived } })
  }

  getOrder(id: number): Promise<WarehouseOrder> {
    return this.get<WarehouseOrder>(`/warehouse/orders/${id}`)
  }

  mergeOrders(targetOrderId: number, input: MergeWarehouseOrdersRequest): Promise<WarehouseOrderMergeResponse> {
    return this.post<WarehouseOrderMergeResponse, MergeWarehouseOrdersRequest>(
      `/warehouse/orders/${targetOrderId}/merge`,
      input,
    )
  }

  addItem(orderId: number, input: WarehouseOrderItemInput): Promise<WarehouseOrder> {
    return this.post<WarehouseOrder, WarehouseOrderItemInput>(
      `/warehouse/orders/${orderId}/items`,
      input,
    )
  }

  getPallets(orderId: number): Promise<WarehousePallet[]> {
    return this.get<WarehousePallet[]>(`/warehouse/orders/${orderId}/pallets`)
  }

  getPalletStatuses(orderId: number): Promise<StatusResponse[]> {
    return this.get<StatusResponse[]>(`/warehouse/orders/${orderId}/pallets/statuses`)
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
    return this.post<void, WarehouseItemIdInput>(
      `/warehouse/orders/${orderId}/pallets/${palletId}/items`,
      { itemId },
    )
  }

  removePalletItem(
    orderId: number,
    palletId: number,
    itemId: number,
  ): Promise<void> {
    return this.delete<void>(`/warehouse/orders/${orderId}/pallets/${palletId}/items/${itemId}`)
  }

  assignPalletToDepartmentOrder(
    orderId: number,
    palletId: number,
    departmentOrderId: number,
  ): Promise<WarehousePallet> {
    return this.post<WarehousePallet, WarehousePalletAssignmentInput>(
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
    return this.post<void, WarehouseItemIdInput>(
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

  printPackageLabel(
    orderId: number,
    packageId: number,
    printClientId: number,
  ): Promise<WarehousePackageLabelPrintResponse> {
    return this.post<WarehousePackageLabelPrintResponse, { printClientId: number }>(
      `/warehouse/orders/${orderId}/packages/${packageId}/print-label`,
      { printClientId },
    )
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
    input: WarehouseStartCollectionInput = {},
  ): Promise<WarehouseOrder> {
    return this.post<WarehouseOrder, WarehouseStartCollectionRequest>(
      `/warehouse/orders/${id}/start-collection`,
      { createSession: input.createSession ?? true, noContainers: input.noContainers, invertedPacking: input.invertedPacking },
    )
  }

  finishCollection(id: number, force = false): Promise<FinishWarehouseCollectionResponse> {
    return this.post<FinishWarehouseCollectionResponse, { force: boolean }>(`/warehouse/orders/${id}/finish-collection${force ? '/force' : ''}`, { force })
  }

  markReadyForTransport(
    id: number,
    pallets: WarehouseTransportPalletInput[],
    packages: WarehouseTransportPackageInput[] = [],
    printClientId?: number,
  ): Promise<WarehouseOrder> {
    return this.post<WarehouseOrder, WarehouseMarkReadyForTransportInput>(
      `/warehouse/orders/${id}/mark-ready-for-transport`,
      { pallets, packages, printClientId },
    )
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
    input: WarehouseCollectItemInput = {},
  ): Promise<WarehouseOrderItem> {
    return this.post<WarehouseOrderItem, WarehouseCollectItemInput>(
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
    return this.post<void, WarehouseSendErrorItemInput>(
      `/warehouse/orders/${orderId}/items/${itemId}/send-to-department`,
      { createIfMissing },
    )
  }

  addErrorItemToPallet(orderId: number, itemId: number, palletId: number): Promise<WarehouseOrderItem> {
    return this.post<WarehouseOrderItem, WarehousePalletItemInput>(
      `/warehouse/orders/${orderId}/items/${itemId}/add-to-warehouse-pallet`,
      { palletId },
    )
  }

  uploadOrderFiles(id: number, files: File[]): Promise<WarehouseOrderFilesUploadResponse> {
    return this.postMultipart<WarehouseOrderFilesUploadResponse>(
      `/warehouse/orders/${id}/files`,
      { files },
    )
  }

  downloadOrderFiles(id: number): Promise<DownloadedFile> {
    return this.download(`/warehouse/orders/${id}/files/download`, `zamowienie-${id}-pliki.zip`)
  }

  validateImport(
    file: File,
    input: WarehouseOrderImportRequest,
  ): Promise<WarehouseOrderImportValidation> {
    return this.postMultipart<WarehouseOrderImportValidation>(
      '/warehouse/orders/import/validate',
      { file, import: input },
      { jsonFields: ['import'] },
    )
  }

  createOrderFromImport(file: File, input: WarehouseOrderImportRequest): Promise<WarehouseOrder> {
    return this.postMultipart<WarehouseOrder>(
      '/warehouse/orders/import',
      { file, import: input },
      { jsonFields: ['import'] },
    )
  }
}

export const warehouseApiClient = new WarehouseApiClient()
