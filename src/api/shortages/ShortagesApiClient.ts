import { ApiClient } from '@/api/ApiClient'
import type {
  MoveShortageDepartmentInput,
  ShortageInput,
  ShortagePatchInput,
  ShortagesQuery,
} from '@/types/shortages/requests/shortages.request.types'
import type { Shortage } from '@/types/shortages/responses/shortages.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

export class ShortagesApiClient extends ApiClient {
  getShortages(query: ShortagesQuery = {}): Promise<Shortage[]> {
    return this.get<Shortage[]>('/shortages', {
      params: query,
    })
  }

  getStatuses(): Promise<StatusResponse[]> {
    return this.get<StatusResponse[]>('/shortages/statuses')
  }

  createShortage(input: ShortageInput): Promise<Shortage> {
    return this.post<Shortage, ShortageInput>('/shortages', input, {
      showErrorToast: false,
    })
  }

  patchShortage(id: number, input: ShortagePatchInput): Promise<Shortage> {
    return this.patch<Shortage, ShortagePatchInput>(`/shortages/${id}`, input)
  }

  patchShortageStatus(id: number, status: string, expectedUpdatedAt?: string): Promise<Shortage> {
    return this.patch<Shortage, { status: string; expectedUpdatedAt?: string }>(
      `/shortages/${id}/status`,
      { status, expectedUpdatedAt },
    )
  }

  moveShortageDepartment(id: number, input: MoveShortageDepartmentInput): Promise<Shortage> {
    return this.patch<Shortage, MoveShortageDepartmentInput>(`/shortages/${id}/department`, input)
  }

  archiveShortage(id: number): Promise<Shortage> {
    return this.post<Shortage>(`/shortages/${id}/archive`)
  }

  uploadShortageImage(id: number, file: File): Promise<Shortage> {
    const formData = new FormData()
    formData.append('image', file)

    return this.post<Shortage, FormData>(`/shortages/${id}/image`, formData)
  }
}

export const shortagesApiClient = new ShortagesApiClient()
