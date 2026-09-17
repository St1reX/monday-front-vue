import { ApiClient } from '@/api/ApiClient'
import type {
  ProductCreateRequest,
  ProductPatchRequest,
} from '@/types/products/requests/products.request.types'
import type {
  Product,
  ProductAssignee,
  ProductAssignment,
  ProductFile,
  ProductsPage,
} from '@/types/products/responses/products.response.types'

export type ProductsQuery = {
  departmentId?: number
  departmentSlug?: string
  search?: string
  page?: number
  pageSize?: 20 | 30 | 40
}

export type ProductCreatePayload = ProductCreateRequest & {
  image?: File | null
  dxfFiles?: File[]
  manufacturingFiles?: File[]
}

export class ProductsApiClient extends ApiClient {
  getProducts(query: ProductsQuery = {}): Promise<Product[]> {
    return this.get<Product[]>('/products', {
      params: query,
    })
  }

  getProductsPage(query: ProductsQuery & { page: number; pageSize: 20 | 30 | 40 }): Promise<ProductsPage> {
    return this.get<ProductsPage>('/products', {
      params: query,
    })
  }

  getProduct(productId: number): Promise<Product> {
    return this.get<Product>(`/products/${productId}`)
  }

  addProduct(payload: ProductCreatePayload): Promise<Product> {
    const { image, dxfFiles, manufacturingFiles, ...productPayload } = payload
    const formData = new FormData()
    appendProductPayload(formData, productPayload)

    image && formData.append('image', image)
    dxfFiles?.forEach((file) => formData.append('dxf', file))
    manufacturingFiles?.forEach((file) => formData.append('manufacturingFiles', file))

    return this.post<Product, FormData>('/products', formData)
  }

  patchProduct(productId: number, payload: ProductPatchRequest): Promise<Product> {
    return this.patch<Product, ProductPatchRequest>(`/products/${productId}`, payload)
  }

  deleteProduct(productId: number): Promise<{ message: string }> {
    return this.delete<{ message: string }>(`/products/${productId}`)
  }

  getAssignees(): Promise<ProductAssignee[]> {
    return this.get<ProductAssignee[]>('/products/assignees')
  }

  setProductImage(productId: number, file: File): Promise<Product> {
    const formData = new FormData()
    formData.append('image', file)

    return this.post<Product, FormData>(`/products/${productId}/images`, formData)
  }

  deleteProductImage(productId: number): Promise<Product> {
    return this.delete<Product>(`/products/${productId}/images`)
  }

  getDxfFiles(productId: number): Promise<ProductFile[]> {
    return this.get<ProductFile[]>(`/products/${productId}/dxf`)
  }

  addDxfFile(productId: number, file: File): Promise<ProductFile> {
    const formData = new FormData()
    formData.append('dxf', file)

    return this.post<ProductFile, FormData>(`/products/${productId}/dxf`, formData)
  }

  deleteDxfFile(productId: number, fileId: number): Promise<{ message: string }> {
    return this.delete<{ message: string }>(`/products/${productId}/dxf/${fileId}`)
  }

  getManufacturingFiles(productId: number): Promise<ProductFile[]> {
    return this.get<ProductFile[]>(`/products/${productId}/manufacturing-files`)
  }

  addManufacturingFile(productId: number, file: File): Promise<ProductFile> {
    const formData = new FormData()
    formData.append('file', file)

    return this.post<ProductFile, FormData>(`/products/${productId}/manufacturing-files`, formData)
  }

  deleteManufacturingFile(productId: number, fileId: number): Promise<{ message: string }> {
    return this.delete<{ message: string }>(`/products/${productId}/manufacturing-files/${fileId}`)
  }

  setProductAssignment(productId: number, assignedToId: number | null): Promise<ProductAssignment> {
    return this.put<ProductAssignment, { assignedToId: number | null }>(
      `/products/${productId}/assignment`,
      { assignedToId },
    )
  }
}

export const productsApiClient = new ProductsApiClient()

function appendProductPayload(formData: FormData, payload: ProductCreateRequest): void {
  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return
    }

    formData.append(key, String(value))
  })
}
