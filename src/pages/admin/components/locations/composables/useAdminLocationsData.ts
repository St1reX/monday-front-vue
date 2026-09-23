import { ref, watch, type Ref } from 'vue'

import { locationsApiClient } from '@/api/locations/LocationsApiClient'
import type {
  LocationKind,
  LocationResponse,
} from '@/types/locations/responses/locations.response.types'

export function useAdminLocationsData(activeLocationKind: Ref<LocationKind>) {
  const locations = ref<LocationResponse[]>([])
  const isLoading = ref(false)

  watch(
    activeLocationKind,
    () => {
      void loadLocations()
    },
    { immediate: true },
  )

  async function loadLocations(): Promise<void> {
    isLoading.value = true

    try {
      locations.value = activeLocationKind.value === 'warehouse'
        ? await locationsApiClient.getWarehouses()
        : await locationsApiClient.getProductionSites()
    } finally {
      isLoading.value = false
    }
  }

  return {
    locations,
    isLoading,
    loadLocations,
  }
}
