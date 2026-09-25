import { ApiClient } from '@/api/ApiClient'
import type {
  MaterialRollCreatePayload,
  MaterialRollInstallPayload,
  MaterialRollUpdatePayload,
} from '@/types/material-inventory/requests/materialInventory.request.types'
import type { MaterialRoll } from '@/types/material-inventory/responses/materialInventory.response.types'

export class MaterialInventoryApiClient extends ApiClient {
  getRolls(archived = false): Promise<MaterialRoll[]> {
    return this.get<MaterialRoll[]>('/material-inventory/rolls', { params: { archived } })
  }

  createRoll(payload: MaterialRollCreatePayload): Promise<MaterialRoll> {
    return this.post<MaterialRoll, MaterialRollCreatePayload>('/material-inventory/rolls', payload)
  }

  updateRoll(id: number, payload: MaterialRollUpdatePayload): Promise<MaterialRoll> {
    return this.patch<MaterialRoll, MaterialRollUpdatePayload>(`/material-inventory/rolls/${id}`, payload)
  }

  deleteRoll(id: number): Promise<{ message: string }> {
    return this.delete<{ message: string }>(`/material-inventory/rolls/${id}`)
  }

  uploadDocument(id: number, document: File): Promise<MaterialRoll> {
    return this.postMultipart<MaterialRoll>(`/material-inventory/rolls/${id}/document`, { document })
  }

  deleteDocument(id: number): Promise<MaterialRoll> {
    return this.delete<MaterialRoll>(`/material-inventory/rolls/${id}/document`)
  }

  installRoll(id: number, payload: MaterialRollInstallPayload): Promise<MaterialRoll> {
    return this.post<MaterialRoll, MaterialRollInstallPayload>(`/material-inventory/rolls/${id}/install`, payload)
  }

  archiveRoll(id: number): Promise<MaterialRoll> {
    return this.post<MaterialRoll>(`/material-inventory/rolls/${id}/archive`)
  }

  unarchiveRoll(id: number): Promise<MaterialRoll> {
    return this.post<MaterialRoll>(`/material-inventory/rolls/${id}/unarchive`)
  }
}

export const materialInventoryApiClient = new MaterialInventoryApiClient()
