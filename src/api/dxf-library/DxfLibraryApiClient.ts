import { ApiClient } from '@/api/ApiClient'
import type { DxfLibraryEntry } from '@/types/dxf-library/responses/dxfLibrary.response.types'

export class DxfLibraryApiClient extends ApiClient {
  getLibrary(): Promise<DxfLibraryEntry[]> {
    return this.get('/dxf-library')
  }

  getFile(path: string, signal?: AbortSignal): Promise<Blob> {
    return this.get('/dxf-library/file', {
      params: { path },
      responseType: 'blob',
      signal,
      showErrorToast: !signal,
    })
  }
}

export const dxfLibraryApiClient = new DxfLibraryApiClient()
