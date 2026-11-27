import type { DriverTransport } from '@/types/drivers/responses/drivers.response.types'
import type { DriverCargoRow } from '@/types/drivers/responses/driverTransportCargo.response.types'

export function driverTransportCargoRows(transport: DriverTransport): DriverCargoRow[] {
  return [
    ...transport.pallets.map((item) => ({
      ...item,
      kind: 'pallet' as const,
      skuCode: null,
      quantity: 1,
      orderId: null,
    })),
    ...transport.orderItems.map((item) => ({
      ...item,
      kind: 'order_item' as const,
      weightKg: null,
    })),
    ...transport.shortages.map((item) => ({
      ...item,
      kind: 'shortage' as const,
      weightKg: null,
      orderId: null,
    })),
  ]
}
