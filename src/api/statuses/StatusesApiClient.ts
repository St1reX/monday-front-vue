import { ApiClient } from '@/api/ApiClient'
import type { CreateEditableStatusInput, UpdateEditableStatusInput } from '@/types/statuses/requests/statuses.request.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

export class StatusesApiClient extends ApiClient {
  getStatuses(): Promise<StatusResponse[]> {
    return this.get<StatusResponse[]>('/statuses')
  }

  createStatus(input: CreateEditableStatusInput): Promise<StatusResponse> {
    return this.post<StatusResponse, CreateEditableStatusInput>('/statuses', input)
  }

  updateStatus(id: number, input: UpdateEditableStatusInput): Promise<StatusResponse> {
    return this.patch<StatusResponse, UpdateEditableStatusInput>(`/statuses/${id}`, input)
  }

  deleteStatus(id: number): Promise<void> {
    return this.delete<void>(`/statuses/${id}`)
  }
}

export const statusesApiClient = new StatusesApiClient()
