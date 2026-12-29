import { ApiClient } from '@/api/ApiClient'
import type { DxfLibraryEntry } from '@/types/dxf-library/responses/dxfLibrary.response.types'
import type { ProductFile } from '@/types/products/responses/products.response.types'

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

  assignFile(path: string, productId: number): Promise<ProductFile> {
    return this.post('/dxf-library/assign', { path, productId })
  }
}

export const dxfLibraryApiClient = new DxfLibraryApiClient()
