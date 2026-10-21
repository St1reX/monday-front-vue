import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { locationsApiClient } from '@/api/locations/LocationsApiClient'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type {
  LocationKind,
  LocationResponse,
} from '@/types/locations/responses/locations.response.types'
import { useAdminLocationsData } from './useAdminLocationsData'
import { useAdminLocationsForms } from './useAdminLocationsForms'

export function useAdminLocations() {
  const route = useRoute()
  const confirm = useAppConfirm()
  const toast = useAppToast()
  const selectedLocation = ref<LocationResponse | null>(null)
  const search = ref('')
  const activeLocationKind = computed<LocationKind>(() =>
    route.query.locationType === 'warehouse' ? 'warehouse' : 'production-site',
  )
  const data = useAdminLocationsData(activeLocationKind)
  const forms = useAdminLocationsForms({
    activeLocationKind,
    loadLocations: data.loadLocations,
    selectLocation: (location) => {
      selectedLocation.value = location
    },
  })

  const filteredLocations = computed(() => {
    const query = search.value.trim().toLowerCase()

    if (!query) return data.locations.value

    return data.locations.value.filter((location) =>
      [
        location.name,
        location.shortcut,
        location.street,
        location.buildingNumber,
        location.city,
        location.postalCode,
        location.countryCode,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    )
  })

  const locationsWithAddress = computed(() =>
    data.locations.value.filter((location) => location.city || location.street).length,
  )
  const locationsWithCoordinates = computed(() =>
    data.locations.value.filter(
      (location) => location.latitude !== null && location.longitude !== null,
    ).length,
  )

  watch(
    [activeLocationKind, filteredLocations],
    () => {
      const selectedId = selectedLocation.value?.id
      selectedLocation.value = filteredLocations.value.find((location) => location.id === selectedId)
        ?? filteredLocations.value[0]
        ?? null
    },
    { immediate: true },
  )

  function getLocationKindLabel(): string {
    return activeLocationKind.value === 'warehouse' ? 'magazynów' : 'zakładów produkcyjnych'
  }

  function confirmDeleteLocation(location: LocationResponse): void {
    const locationLabel = activeLocationKind.value === 'warehouse' ? 'magazyn' : 'zakład produkcyjny'

    confirm.require({
      header: `Usunąć ${locationLabel}?`,
      message: `„${location.name}” zostanie trwale usunięty. Tej operacji nie można cofnąć.`,
      acceptLabel: 'Usuń',
      accept: async () => {
        if (activeLocationKind.value === 'warehouse') {
          await locationsApiClient.deleteWarehouse(location.id)
        } else {
          await locationsApiClient.deleteProductionSite(location.id)
        }

        await data.loadLocations()
        toast.success('Usunięto lokalizację')
      },
    })
  }

  return {
    ...data,
    ...forms,
    activeLocationKind,
    confirmDeleteLocation,
    filteredLocations,
    getLocationKindLabel,
    locationsWithAddress,
    locationsWithCoordinates,
    search,
    selectedLocation,
  }
}
