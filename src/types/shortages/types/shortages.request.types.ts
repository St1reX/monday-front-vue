import type { ShortageSourceCode } from '@/constants/shortages/shortages.const'

export type ShortagesQuery = {
  departmentId?: number
  departmentSlug?: string
  status?: string
  isArchived?: boolean
}

export type ShortageInput = {
  departmentId?: number
  departmentSlug?: string
  productId?: number | null
  sourceWarehouseOrderId?: number
  sourceWarehouseOrderItemId?: number
  skuCode?: string
  productName?: string
  dimension: string | null
  quantity: number
  reason: string | null
  imagePath: string | null
  source: ShortageSourceCode | null
  laserId?: number | null
  status: string
  allowDuplicate?: boolean
}

export type ShortagePatchInput = Partial<Omit<ShortageInput, 'allowDuplicate'>> & {
  expectedUpdatedAt?: string
}

export type MoveShortageDepartmentInput = {
  departmentId?: number
  departmentSlug?: string
}
