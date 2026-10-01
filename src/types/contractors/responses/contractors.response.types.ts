import type { OrderContractorCourier } from '@/constants/contractors/contractorCouriers.const'

export type Contractor = {
  id: number
  name: string
  photo: string | null
  email: string | null
  phone: string | null
  street: string | null
  buildingNumber: string | null
  city: string | null
  postalCode: string | null
  country: string
  latitude: number | null
  longitude: number | null
  preferredCourier: OrderContractorCourier
  preferredCourierLabel: string
  active: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export type DeleteContractorResponse = {
  message: string
}

export type ContractorCourierOption = {
  value: OrderContractorCourier
  label: string
}
