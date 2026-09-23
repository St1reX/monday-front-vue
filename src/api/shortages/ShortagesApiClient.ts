import { ApiClient } from '@/api/ApiClient'
import type {
  ShortageInput,
  ShortagePatchInput,
  ShortageStatusPatchInput,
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
    return this.patch<Shortage, ShortageStatusPatchInput>(
      `/shortages/${id}/status`,
      { status, expectedUpdatedAt },
    )
  }

  archiveShortage(id: number): Promise<Shortage> {
    return this.post<Shortage>(`/shortages/${id}/archive`)
  }

  uploadShortageImage(id: number, file: File): Promise<Shortage> {
    return this.postMultipart<Shortage>(`/shortages/${id}/image`, { image: file })
  }
}

export const shortagesApiClient = new ShortagesApiClient()
