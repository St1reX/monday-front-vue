import { ApiClient } from '@/api/ApiClient'
import type { Product, ProductFile } from '@/types/products/types/products.response.types'

export type ProductsQuery = {
  departmentId?: number
  departmentSlug?: string
  search?: string
}

export class ProductsApiClient extends ApiClient {
  getProducts(query: ProductsQuery = {}): Promise<Product[]> {
    return this.get<Product[]>('/products', {
      params: query,
    })
  }

  setProductImage(productId: number, file: File): Promise<Product> {
    const formData = new FormData()
    formData.append('image', file)

    return this.post<Product, FormData>(`/products/${productId}/images`, formData)
  }

  getDxfFiles(productId: number): Promise<ProductFile[]> {
    return this.get<ProductFile[]>(`/products/${productId}/dxf`)
  }

  addDxfFile(productId: number, file: File): Promise<ProductFile> {
    const formData = new FormData()
    formData.append('dxf', file)

    return this.post<ProductFile, FormData>(`/products/${productId}/dxf`, formData)
  }
}

export const productsApiClient = new ProductsApiClient()
