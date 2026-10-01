import type { LocationMapPoint } from '@/pages/admin/components/shared/maps/locationMap.types'
import type {
  LocationKind,
  LocationResponse,
} from '@/types/locations/responses/locations.response.types'

export function toCompanyLocationMapPoint(
  location: LocationResponse,
  kind: LocationKind,
): LocationMapPoint {
  const address = [
    [location.street, location.buildingNumber].filter(Boolean).join(' '),
    [location.postalCode, location.city].filter(Boolean).join(' '),
    location.countryCode,
  ]
    .filter(Boolean)
    .join(', ')

  return {
    id: `${kind}-${location.id}`,
    label: location.name,
    kind,
    latitude: location.latitude,
    longitude: location.longitude,
    address: address || null,
  }
}
