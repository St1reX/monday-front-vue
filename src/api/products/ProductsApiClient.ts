import { ApiClient } from '@/api/ApiClient'
import type { DownloadedFile } from '@/api/files/download'
import type {
  ProductCreatePayload,
  ProductPatchRequest,
  ContainerRequest,
  ProductsQuery,
} from '@/types/products/requests/products.request.types'
import type {
  Product,
  ProductAssignee,
  ProductAssignment,
  Container,
  ProductFile,
  ProductsPage,
} from '@/types/products/responses/products.response.types'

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
    const { productionElementDxfFiles: _productionElementDxfFiles, ...productPayload } = payload

    return this.postMultipart<Product>('/products', productPayload, {
      fileFields: {
        dxfFiles: 'dxf',
      },
      jsonFields: ['containers', 'productionElements'],
    })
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

  getContainers(): Promise<Container[]> {
    return this.get<Container[]>('/products/containers')
  }

  createContainer(payload: ContainerRequest): Promise<Container> {
    return this.post<Container, ContainerRequest>('/products/containers', payload)
  }

  patchContainer(containerId: number, payload: ContainerRequest): Promise<Container> {
    return this.patch<Container, ContainerRequest>(`/products/containers/${containerId}`, payload)
  }

  deleteContainer(containerId: number): Promise<{ message: string }> {
    return this.delete<{ message: string }>(`/products/containers/${containerId}`)
  }

  setProductImage(productId: number, file: File): Promise<Product> {
    return this.postMultipart<Product>(`/products/${productId}/images`, { image: file })
  }

  deleteProductImage(productId: number): Promise<Product> {
    return this.delete<Product>(`/products/${productId}/images`)
  }

  getDxfFiles(productId: number): Promise<ProductFile[]> {
    return this.get<ProductFile[]>(`/products/${productId}/dxf`)
  }

  downloadFilesArchive(productId: number): Promise<DownloadedFile | null> {
    return this.downloadOrNull(`/products/${productId}/files/download`, `produkt-${productId}.zip`)
  }

  addDxfFile(productId: number, file: File): Promise<ProductFile> {
    return this.postMultipart<ProductFile>(`/products/${productId}/dxf`, { dxf: file })
  }

  setProductionElementDxfFile(productId: number, elementId: number, file: File): Promise<void> {
    return this.postMultipart<void>(`/products/${productId}/production-elements/${elementId}/dxf`, { dxf: file })
  }

  deleteDxfFile(productId: number, fileId: number): Promise<{ message: string }> {
    return this.delete<{ message: string }>(`/products/${productId}/dxf/${fileId}`)
  }

  getManufacturingFiles(productId: number): Promise<ProductFile[]> {
    return this.get<ProductFile[]>(`/products/${productId}/manufacturing-files`)
  }

  addManufacturingFile(productId: number, file: File): Promise<ProductFile> {
    return this.postMultipart<ProductFile>(`/products/${productId}/manufacturing-files`, { file })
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
