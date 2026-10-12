import { ref, type Ref } from 'vue'

import { locationsApiClient } from '@/api/locations/LocationsApiClient'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { LocationSavePayload } from '@/types/locations/requests/locations.request.types'
import type {
  LocationKind,
  LocationResponse,
} from '@/types/locations/responses/locations.response.types'

export function useAdminLocationsForms(input: {
  activeLocationKind: Ref<LocationKind>
  loadLocations: () => Promise<void>
  selectLocation: (location: LocationResponse) => void
}) {
  const toast = useAppToast()
  const dialogVisible = ref(false)
  const editedLocation = ref<LocationResponse | null>(null)
  const isSaving = ref(false)

  function openCreateDialog(): void {
    editedLocation.value = null
    dialogVisible.value = true
  }

  function openEditDialog(location: LocationResponse): void {
    editedLocation.value = location
    input.selectLocation(location)
    dialogVisible.value = true
  }

  async function saveLocation(payload: LocationSavePayload): Promise<void> {
    if (isSaving.value) return

    isSaving.value = true

    try {
      const kind = input.activeLocationKind.value
      const savedLocation = editedLocation.value
        ? await updateLocation(kind, editedLocation.value.id, payload)
        : await createLocation(kind, payload)

      dialogVisible.value = false
      input.selectLocation(savedLocation)
      await input.loadLocations()
      toast.success(editedLocation.value ? 'Zapisano lokalizację' : 'Dodano lokalizację')
    } finally {
      isSaving.value = false
    }
  }

  function createLocation(kind: LocationKind, payload: LocationSavePayload): Promise<LocationResponse> {
    return kind === 'warehouse'
      ? locationsApiClient.createWarehouse(payload)
      : locationsApiClient.createProductionSite(payload)
  }

  function updateLocation(
    kind: LocationKind,
    id: number,
    payload: LocationSavePayload,
  ): Promise<LocationResponse> {
    return kind === 'warehouse'
      ? locationsApiClient.patchWarehouse(id, payload)
      : locationsApiClient.patchProductionSite(id, payload)
  }

  return {
    dialogVisible,
    editedLocation,
    isSaving,
    openCreateDialog,
    openEditDialog,
    saveLocation,
  }
}
