import type { WarehouseOrderItem } from '@/types/warehouse/responses/warehouse.response.types'

export function getWarehouseContainerNames(item: WarehouseOrderItem, isSmallOrder: boolean): string {
  if (isSmallOrder) return item.package?.name ?? ''

  return [item.pallet?.name, ...item.departmentPallets.map((pallet) => pallet.name)]
    .filter((name, index, names): name is string => Boolean(name) && names.indexOf(name) === index)
    .join(', ')
}
