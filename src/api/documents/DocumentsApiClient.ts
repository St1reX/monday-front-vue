import { ApiClient } from '@/api/ApiClient'
import type { PwpListQuery } from '@/types/documents/requests/pwp.request.types'
import type { PwpDocument, PwpPageResponse } from '@/types/documents/responses/pwp.response.types'

export class DocumentsApiClient extends ApiClient {
  getPwpDocuments(query: PwpListQuery): Promise<PwpPageResponse> {
    return this.get<PwpPageResponse>('/optima/pwp', { params: query })
  }

  getPwpDocument(operationId: string): Promise<PwpDocument> {
    return this.get<PwpDocument>(`/optima/pwp/${encodeURIComponent(operationId)}`)
  }
}

export const documentsApiClient = new DocumentsApiClient()
