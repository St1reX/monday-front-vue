import type { PwpKind, PwpState } from '@/constants/documents/pwp.const'

export type PwpDocument = {
  id: number
  operationId: string
  kind: PwpKind
  state: PwpState
  createdAt: string
  updatedAt: string
  finishedAt: string | null
}

export type PwpPageResponse = {
  items: (PwpDocument & { departmentSlugs: string[] })[]
  total: number
  page: number
  pageSize: number
}

export type PwpDocumentDetails = PwpDocument & {
  items: {
    productId: number
    skuCode: string
    model: string
    quantity: number
  }[]
}
