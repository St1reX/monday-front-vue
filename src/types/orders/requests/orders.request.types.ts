import type { PalletType } from '@/constants/pallets/pallets.const'

export type OrdersQuery = {
  departmentId?: number
  contractorId?: number
  status?: string
  type?: string
  isArchived?: boolean
}

export type OrderItemPatchInput = {
  laserId?: number | null
  status?: string | null
  assignedToId?: number | null
  manualDimensions?: string | null
  notes?: string | null
  expectedUpdatedAt?: string
}

export type PalletInput = {
  type: PalletType
  ownerUserId: number
  weight?: number | null
  extraWeight?: number | null
  manualWeightKg?: number | null
  sortOrder?: number | null
}

export type PalletPatchInput = Partial<Omit<PalletInput, 'ownerUserId'>>

export type PalletItemsInput = {
  itemIds: number[]
}

export type ImportPalletInput = {
  palletId: number
}

export type CuttingPalletInput = {
  person?: string | null
}

export type OrderMenuPatchInput = {
  dateTo?: string | null
  notes?: string | null
}

export type OrderItemStatusPatchInput = {
  status: string | null
  expectedUpdatedAt?: string
}

export type OrderItemPalletAssignmentInput = {
  palletId: number | null
  expectedUpdatedAt?: string
}

export type OrderItemCuttingPalletAssignmentInput = {
  cuttingPalletId: number | null
  expectedUpdatedAt?: string
}

export type AssignOrderItemsMachineInput = {
  machineId: number
}
