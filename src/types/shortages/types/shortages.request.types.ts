export type ShortagesQuery = {
  departmentId?: number
  departmentSlug?: string
  status?: string
  isArchived?: boolean
}

export type ShortageInput = {
  departmentId?: number
  departmentSlug?: string
  productId?: number
  sourceWarehouseOrderId?: number
  sourceWarehouseOrderItemId?: number
  skuCode?: string
  productName?: string
  dimension: string | null
  quantity: number
  reason: string | null
  imagePath: string | null
  source: string | null
  orderId: string | null
  laserId?: number | null
  status: string
  allowDuplicate?: boolean
}

export type ShortagePatchInput = Partial<Omit<ShortageInput, 'allowDuplicate' | 'orderId'>>

export type MoveShortageDepartmentInput = {
  departmentId?: number
  departmentSlug?: string
}
