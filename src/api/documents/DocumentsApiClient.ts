import { ApiClient } from '@/api/ApiClient'
import type { PwpListQuery } from '@/types/documents/requests/pwp.request.types'
import type { PwpDocumentDetails, PwpPageResponse } from '@/types/documents/responses/pwp.response.types'

export class DocumentsApiClient extends ApiClient {
  getPwpDocuments(query: PwpListQuery): Promise<PwpPageResponse> {
    return this.get<PwpPageResponse>('/optima/pwp', { params: query })
  }

  getPwpDocument(operationId: string): Promise<PwpDocumentDetails> {
    return this.get<PwpDocumentDetails>(`/optima/pwp/${encodeURIComponent(operationId)}`)
  }
}

export const documentsApiClient = new DocumentsApiClient()
