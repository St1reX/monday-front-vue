import { ApiClient } from '@/api/ApiClient'
import type { ProductFile } from '@/types/products/types/products.response.types'

export class ProductsApiClient extends ApiClient {
  addDxfFile(productId: number, file: File): Promise<ProductFile> {
    const formData = new FormData()
    formData.append('dxf', file)

    return this.post<ProductFile, FormData>(`/products/${productId}/dxf`, formData)
  }
}

export const productsApiClient = new ProductsApiClient()
