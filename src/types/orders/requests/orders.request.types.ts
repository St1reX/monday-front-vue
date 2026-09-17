import type { PalletType } from '@/constants/pallets/pallets.const'

export type OrdersQuery = {
  departmentId?: number
  contractorId?: number
  status?: string
  type?: string
  isArchived?: boolean
}

export type OrderInput = {
  departmentId: number
  contractorId?: number | null
  status: string | null
  type?: string
  name: string | null
  company: string | null
  dateFrom: string | null
  dateTo: string | null
  notes: string | null
}

export type OrderPatchInput = Partial<OrderInput>

export type OrderItemInput = {
  productId: number
  laserId?: number | null
  status: string
  laserStatus: string
  quantity: number
  assignedToId?: number | null
  notes: string | null
  sortOrder?: number | null
  cutAt: string | null
  finishedAt: string | null
}

export type OrderItemPatchInput = Partial<OrderItemInput>
  & { expectedUpdatedAt?: string }

export type PalletInput = {
  name?: string
  type?: PalletType | null
  weight?: number | null
  extraWeight?: number | null
  manualWeightKg?: number | null
  sortOrder?: number | null
}

export type PalletPatchInput = Omit<Partial<PalletInput>, 'name'>

export type PalletItemsInput = {
  itemIds: number[]
}

export type ImportPalletInput = {
  palletId: number
}
