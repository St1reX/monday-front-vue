import { ApiClient } from '@/api/ApiClient'
import type { LocationSavePayload } from '@/types/locations/requests/locations.request.types'
import type { LocationResponse } from '@/types/locations/responses/locations.response.types'

export class LocationsApiClient extends ApiClient {
  getWarehouses(): Promise<LocationResponse[]> {
    return this.get<LocationResponse[]>('/locations/warehouses')
  }

  getProductionSites(): Promise<LocationResponse[]> {
    return this.get<LocationResponse[]>('/locations/production-sites')
  }

  createWarehouse(input: LocationSavePayload): Promise<LocationResponse> {
    return this.post<LocationResponse, LocationSavePayload>('/locations/warehouses', input)
  }

  createProductionSite(input: LocationSavePayload): Promise<LocationResponse> {
    return this.post<LocationResponse, LocationSavePayload>('/locations/production-sites', input)
  }

  patchWarehouse(id: number, input: LocationSavePayload): Promise<LocationResponse> {
    return this.patch<LocationResponse, LocationSavePayload>(`/locations/warehouses/${id}`, input)
  }

  patchProductionSite(id: number, input: LocationSavePayload): Promise<LocationResponse> {
    return this.patch<LocationResponse, LocationSavePayload>(`/locations/production-sites/${id}`, input)
  }

  deleteWarehouse(id: number): Promise<{ message: string }> {
    return this.delete<{ message: string }>(`/locations/warehouses/${id}`)
  }

  deleteProductionSite(id: number): Promise<{ message: string }> {
    return this.delete<{ message: string }>(`/locations/production-sites/${id}`)
  }
}

export const locationsApiClient = new LocationsApiClient()
