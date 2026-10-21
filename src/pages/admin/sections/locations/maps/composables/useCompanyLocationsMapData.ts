import { computed, onMounted, ref } from 'vue'

import { locationsApiClient } from '@/api/locations/LocationsApiClient'
import type { LocationResponse } from '@/types/locations/responses/locations.response.types'
import { toCompanyLocationMapPoint } from '../locationsMap.utils'

export function useCompanyLocationsMapData() {
  const isLoading = ref(false)
  const productionSites = ref<LocationResponse[]>([])
  const warehouses = ref<LocationResponse[]>([])

  const points = computed(() => [
    ...productionSites.value.map((location) => toCompanyLocationMapPoint(location, 'production-site')),
    ...warehouses.value.map((location) => toCompanyLocationMapPoint(location, 'warehouse')),
  ])

  onMounted(() => {
    void loadLocations()
  })

  async function loadLocations(): Promise<void> {
    isLoading.value = true

    try {
      const [productionSiteList, warehouseList] = await Promise.all([
        locationsApiClient.getProductionSites(),
        locationsApiClient.getWarehouses(),
      ])
      productionSites.value = productionSiteList
      warehouses.value = warehouseList
    } finally {
      isLoading.value = false
    }
  }

  return {
    isLoading,
    points,
  }
}
