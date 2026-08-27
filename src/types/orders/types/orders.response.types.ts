import type { StatusResponse } from '@/types/statuses/types/statuses.response.types'

export type OrderDepartment = {
  id: number
  slug: string
  name: string
  shortcut: string | null
}

export type OrderContractor = {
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
  preferredCourier: string
}

export type Order = {
  id: number
  departmentId: number
  department: OrderDepartment
  contractorId: number | null
  contractor: OrderContractor | null
  sourceWarehouseOrderId: number | null
  status: StatusResponse | null
  type: string
  name: string | null
  company: string | null
  isArchived: boolean
  dateFrom: string | null
  dateTo: string | null
  notes: string | null
  createdBy: string | null
  itemsCount: number
  createdAt: string
  updatedAt: string
}

export type OrderItemProduct = {
  id: number
  skuCode: string
  model: string
  imagePath: string | null
  thumbnailPath: string | null
}

export type OrderItem = {
  id: number
  orderId: number
  productId: number
  product: OrderItemProduct
  palletId: number | null
  laserId: number | null
  laser: {
    id: number
    name: string
  } | null
  sourceWarehouseOrderItemId: number | null
  status: StatusResponse | null
  laserStatus: StatusResponse
  quantity: number
  notes: string | null
  sortOrder: number | null
  cutAt: string | null
  finishedAt: string | null
  finishedBy: {
    id: number
    username: string
  } | null
  createdAt: string
  updatedAt: string
}

export type DeleteOrderResult = {
  message: string
}

