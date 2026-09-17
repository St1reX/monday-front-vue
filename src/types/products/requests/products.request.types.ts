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
  minStock?: number | null
  maxStock?: number | null
  thumbnailPath?: string | null
  imagePath?: string | null
  weightKg?: number | null
  assignedToId?: number | null
}

export type ProductPatchRequest = Partial<ProductCreateRequest>
