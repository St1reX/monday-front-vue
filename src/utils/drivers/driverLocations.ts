import type { DriverRouteInput } from '@/types/drivers/requests/drivers.request.types'
import type {
  LocationResponse,
  LocationKind,
} from '@/types/locations/responses/locations.response.types'

export type DriverLocationOption = { key: string; id: number; kind: LocationKind; label: string }

export function toDriverLocationOptions(
  warehouses: LocationResponse[],
  sites: LocationResponse[],
): DriverLocationOption[] {
  return [
    ...warehouses.map((location) => ({
      key: `warehouse:${location.id}`,
      id: location.id,
      kind: 'warehouse' as const,
      label: `Magazyn · ${location.name}`,
    })),
    ...sites.map((location) => ({
      key: `production-site:${location.id}`,
      id: location.id,
      kind: 'production-site' as const,
      label: `Produkcja · ${location.name}`,
    })),
  ].sort((left, right) => left.label.localeCompare(right.label, 'pl'))
}
export function toDriverRouteInput(
  pickupKey: string | null,
  deliveryKey: string | null,
  locations: DriverLocationOption[],
): DriverRouteInput {
  const pickup = locations.find((location) => location.key === pickupKey)
  const delivery = locations.find((location) => location.key === deliveryKey)
  return {
    pickupWarehouseId: pickup?.kind === 'warehouse' ? pickup.id : null,
    pickupProductionSiteId: pickup?.kind === 'production-site' ? pickup.id : null,
    deliveryWarehouseId: delivery?.kind === 'warehouse' ? delivery.id : null,
    deliveryProductionSiteId: delivery?.kind === 'production-site' ? delivery.id : null,
  }
}
export function getDriverRouteKeys(route: DriverRouteInput): {
  pickup: string | null
  delivery: string | null
} {
  return {
    pickup:
      route.pickupWarehouseId !== null
        ? `warehouse:${route.pickupWarehouseId}`
        : route.pickupProductionSiteId !== null
          ? `production-site:${route.pickupProductionSiteId}`
          : null,
    delivery:
      route.deliveryWarehouseId !== null
        ? `warehouse:${route.deliveryWarehouseId}`
        : route.deliveryProductionSiteId !== null
          ? `production-site:${route.deliveryProductionSiteId}`
          : null,
  }
}
