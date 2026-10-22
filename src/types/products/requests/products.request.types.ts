export type ProductContainerRequest = {
  containerId: number
  quantity: number
}

export type ProductProductionElementRequest = {
  id?: number
  name: string
  warehousePosition?: string | null
  currentStock?: number | null
  quantityPerProduct: number
}

export type ContainerRequest = {
  name: string
}

export type ProductCreateRequest = {
  departmentId: number
  skuCode: string
  model: string
  manualDimensions?: string | null
  manufacturing?: string | null
  heightCm?: number | null
  lengthCm?: number | null
  widthCm?: number | null
  warehousePosition?: string | null
  moq?: number | null
  currentStock?: number | null
  minStock?: number | null
  maxStock?: number | null
  thumbnailPath?: string | null
  imagePath?: string | null
  weightKg?: number | null
  assignedToId?: number | null
  containers?: ProductContainerRequest[]
  productionElements?: ProductProductionElementRequest[]
}

export type ProductPatchRequest = Partial<ProductCreateRequest>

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
  productionElementDxfFiles?: Array<{ name: string; file: File }>
}
