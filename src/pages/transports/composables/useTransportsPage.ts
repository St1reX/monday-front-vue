import { computed, onMounted, onScopeDispose, reactive, ref } from 'vue'
import { ApiError } from '@/api/errors'
import { driversApiClient } from '@/api/drivers/DriversApiClient'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { useDriverTransportsSocket } from '../sockets/useDriverTransportsSocket'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { driversAccess } from '@/constants/access'
import type { DriverLocationOption } from '@/types/drivers/drivers.types'
import type { DriverRouteInput } from '@/types/drivers/requests/drivers.request.types'
import type { ActiveDriverTransport } from '@/types/drivers/responses/drivers.response.types'

type TransportRouteGroup = {
  key: string
  pickup: ActiveDriverTransport['pickup']
  delivery: ActiveDriverTransport['delivery']
  items: ActiveDriverTransport[]
}

export function useTransportsPage() {
  const { canAccess } = useRequireAccess()
  const toast = useAppToast()
  const canCreate = computed(() => canAccess(driversAccess.write))
  const transports = ref<ActiveDriverTransport[]>([])
  const locations = ref<DriverLocationOption[]>([])
  const isLoading = ref(false)
  const isLoadingOptions = ref(false)
  const isSaving = ref(false)
  const loadError = ref('')
  const optionsError = ref('')
  const saveError = ref('')
  const form = reactive<DriverRouteInput & { notes: string }>({
    pickupWarehouseId: null,
    pickupProductionSiteId: null,
    deliveryWarehouseId: null,
    deliveryProductionSiteId: null,
    notes: '',
  })
  let listRequest = 0

  const groupedTransports = computed(() => {
    const groups = new Map<string, TransportRouteGroup>()
    for (const transport of transports.value) {
      const { pickup, delivery } = transport
      const key = `${pickup?.kind}:${pickup?.id}:${delivery?.kind}:${delivery?.id}`
      let group = groups.get(key)
      if (!group) {
        group = { key, pickup, delivery, items: [] }
        groups.set(key, group)
      }
      group.items.push(transport)
    }
    return [...groups.values()]
  })
  const waitingCount = computed(
    () => transports.value.filter((item) => item.status.code === 'pending').length,
  )
  const canSave = computed(
    () =>
      canCreate.value &&
      !isSaving.value &&
      !isLoadingOptions.value &&
      !optionsError.value &&
      (form.pickupWarehouseId !== null || form.pickupProductionSiteId !== null) &&
      (form.deliveryWarehouseId !== null || form.deliveryProductionSiteId !== null) &&
      form.notes.trim().length > 0 &&
      form.notes.trim().length <= 5000,
  )

  async function loadTransports(): Promise<void> {
    const request = ++listRequest
    isLoading.value = true
    loadError.value = ''
    try {
      const items = await driversApiClient.getActiveTransports()
      if (request === listRequest) transports.value = items
    } catch (error) {
      if (request === listRequest)
        loadError.value =
          error instanceof ApiError ? error.message : 'Nie udało się pobrać aktywnych transportów.'
    } finally {
      if (request === listRequest) isLoading.value = false
    }
  }

  async function loadLocations(): Promise<void> {
    isLoadingOptions.value = true
    optionsError.value = ''
    try {
      const items = await driversApiClient.getTransportLocations()
      locations.value = items.map((location) => ({
        id: location.id,
        kind: location.kind,
        label: `${location.kind === 'warehouse' ? 'Magazyn' : 'Produkcja'} · ${location.name}`,
      }))
    } catch (error) {
      optionsError.value =
        error instanceof ApiError ? error.message : 'Nie udało się pobrać lokalizacji.'
    } finally {
      isLoadingOptions.value = false
    }
  }

  async function refresh(): Promise<void> {
    await Promise.all([loadTransports(), ...(canCreate.value ? [loadLocations()] : [])])
  }

  async function saveTransport(): Promise<void> {
    if (!canSave.value) return
    isSaving.value = true
    saveError.value = ''
    try {
      await driversApiClient.createManualTransport({
        ...form,
        notes: form.notes.trim(),
        departmentId: null,
        weightKg: null,
      })
      form.notes = ''
      toast.success('Zlecenie transportu zostało dodane.')
      await loadTransports()
    } catch (error) {
      saveError.value =
        error instanceof ApiError ? error.message : 'Nie udało się zlecić transportu.'
    } finally {
      isSaving.value = false
    }
  }

  useDriverTransportsSocket(loadTransports)
  onMounted(() => {
    void refresh()
  })
  onScopeDispose(() => {
    listRequest++
  })

  return {
    canCreate,
    transports,
    locations,
    isLoading,
    isLoadingOptions,
    isSaving,
    loadError,
    optionsError,
    saveError,
    form,
    groupedTransports,
    waitingCount,
    canSave,
    refresh,
    saveTransport,
  }
}
