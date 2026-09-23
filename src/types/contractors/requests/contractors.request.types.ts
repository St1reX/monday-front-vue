import type { OrderContractorCourier } from '@/constants/contractors/contractorCouriers.const'

export type ContractorFormRequest = {
  name: string
  email?: string | null
  phone?: string | null
  street?: string | null
  buildingNumber?: string | null
  city?: string | null
  postalCode?: string | null
  country?: string
  preferredCourier?: OrderContractorCourier
  sortOrder?: number
  active?: boolean
}

export type ContractorPatchRequest = Partial<ContractorFormRequest>

export type ContractorsQuery = {
  active?: boolean
}

export type ContractorSavePayload = ContractorFormRequest & {
  photo?: File | null
}

export type ContractorPatchPayload = ContractorPatchRequest & {
  photo?: File | null
}
