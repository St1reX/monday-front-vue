import { ApiClient } from '@/api/ApiClient'
import type { UpdateStatusColorInput } from '@/types/statuses/requests/statuses.request.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

export class StatusesApiClient extends ApiClient {
  getStatuses(): Promise<StatusResponse[]> {
    return this.get<StatusResponse[]>('/statuses')
  }

  updateStatusColor(id: number, input: UpdateStatusColorInput): Promise<StatusResponse> {
    return this.patch<StatusResponse, UpdateStatusColorInput>(`/statuses/${id}`, input)
  }
}

export const statusesApiClient = new StatusesApiClient()
