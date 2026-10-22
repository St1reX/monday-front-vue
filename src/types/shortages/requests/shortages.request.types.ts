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
  skuCode?: string
  productName?: string
  dimension: string | null
  quantity: number
  reason: string | null
  imagePath: string | null
  source: ShortageSourceCode | null
  laserId?: number | null
  assignedToId?: number | null
  status?: string
  allowDuplicate?: boolean
}

export type ShortagePatchInput = Partial<Omit<ShortageInput, 'allowDuplicate'>> & {
  expectedUpdatedAt?: string
}

export type ShortageStatusPatchInput = {
  status: string
  expectedUpdatedAt?: string
}
