import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import type { PalletItemSourceType } from '@/constants/pallets/pallets.const'
import type { PalletType } from '@/constants/pallets/pallets.const'
import type { OrderContractorCourier } from '@/constants/contractors/contractorCouriers.const'
import type { WarehouseOrderType } from '@/constants/warehouse/warehouseWorkflow.const'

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
  preferredCourier: OrderContractorCourier
  preferredCourierLabel: string
}

export type Order = {
  id: number
  departmentId: number
  department: OrderDepartment
  contractorId: number | null
  contractor: OrderContractor | null
  sourceWarehouseOrderId: number | null
  sourceWarehouseOrderType: WarehouseOrderType | null
  sourceWarehouseOrderNoContainers: boolean
  status: StatusResponse | null
  type: string
  name: string | null
  company: string | null
  isArchived: boolean
  dateFrom: string | null
  dateTo: string | null
  notes: string | null
  itemsCount: number
  createdAt: string
  updatedAt: string
}

export type OrderItemProduct = {
  id: number
  skuCode: string
  model: string
  manualDimensions: string | null
  thumbnailPath: string | null
  imagePath: string | null
  weightKg: number | null
  assignedToId: number | null
  assignedTo: {
    id: number
    username: string
    avatar: string | null
  } | null
}

export type OrderItem = {
  id: number
  orderId: number
  productId: number
  product: OrderItemProduct
  assignedToId: number | null
  assignedTo: {
    id: number
    username: string
    avatar: string | null
  } | null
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

export type { PalletItemSourceType }

export type PalletItem = {
  id: number
  sourceType: PalletItemSourceType
  orderId: number | null
  warehouseOrderId: number | null
  sourceWarehouseOrderItemId: number | null
  department: {
    id: number
    slug: string
    name: string
  } | null
  productId: number | null
  skuCode: string | null
  model: string | null
  quantity: number
  weightKg: number | null
  totalWeightKg: number
  status: StatusResponse | null
  sortOrder: number | null
  createdAt: string
  updatedAt: string
}

export type Pallet = {
  id: number
  warehouseOrderId: number | null
  ownerDepartmentId: number | null
  name: string
  type: PalletType | null
  weight: number | null
  extraWeight: number | null
  manualWeightKg: number | null
  ready: boolean
  locked: boolean
  status: StatusResponse
  readyForTransportAt: string | null
  pickedUpAt: string | null
  deliveredAt: string | null
  finishedAt: string | null
  sortOrder: number | null
  ownerUser: {
    id: number
    username: string
  } | null
  pickedUpBy: {
    id: number
    username: string
  } | null
  deliveredBy: {
    id: number
    username: string
  } | null
  assignments: Array<{
    orderId: number
    assignedAt: string
    assignedBy: {
      id: number
      username: string
    } | null
  }>
  items: PalletItem[]
  availableItems: PalletItem[]
  summary: {
    itemCount: number
    quantity: number
    productsWeightKg: number
    manualWeightKg: number | null
    totalWeightKg: number
    isManualWeight: boolean
  }
}

export type PalletOwner = NonNullable<Pallet['ownerUser']>

export type CuttingPalletItem = {
  id: number
  orderItemId: number | null
  sortOrder: number | null
  orderItem: {
    id: number
    quantity: number
    sortOrder: number | null
    status: StatusResponse | null
    product: {
      id: number
      skuCode: string
      model: string
    }
  } | null
}

export type CuttingPallet = {
  id: number
  orderId: number | null
  departmentId: number
  name: string
  person: string | null
  sortOrder: number | null
  createdAt: string
  updatedAt: string
  items: CuttingPalletItem[]
}

export type CuttingPalletItemUpdate = Pick<OrderItem, 'id' | 'status' | 'updatedAt'>

export type DeleteOrderResult = {
  message: string
}

export type ReadyForWarehouseErrorDetails = {
  type: 'READY_FOR_WAREHOUSE_VALIDATION'
  hasItems: boolean
  notReadyItems: number
  unassignedItems: number
  notReadyPallets: number
}

export type PalletReadyErrorDetails = {
  type: 'PALLET_READY_VALIDATION'
  hasItems: boolean
  notReadyItems: number
}

export type AssignOrderItemsMachineResult = {
  assignedCount: number
}
