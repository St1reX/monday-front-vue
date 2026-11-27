import { computed, onMounted, onScopeDispose, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api/errors'
import { driversApiClient } from '@/api/drivers/DriversApiClient'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { useDriverTransportsSocket } from '../sockets/useDriverTransportsSocket'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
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
  const route = useRoute()
  const router = useRouter()
  const { canAccess } = useRequireAccess()
  const toast = useAppToast()
  const confirm = useAppConfirm()
  const cancellingId = ref<number | null>(null)
  const canCreate = computed(() => canAccess(driversAccess.write))
  const createDialogVisible = ref(false)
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
      createDialogVisible.value = false
      toast.success('Zlecenie transportu zostało dodane.')
      await loadTransports()
    } catch (error) {
      saveError.value =
        error instanceof ApiError ? error.message : 'Nie udało się zlecić transportu.'
    } finally {
      isSaving.value = false
    }
  }

  function canCancelTransport(transport: ActiveDriverTransport): boolean {
    return (
      canCreate.value &&
      transport.source === 'manual' &&
      ['pending', 'accepted'].includes(transport.status.code)
    )
  }

  function confirmCancelTransport(transport: ActiveDriverTransport): void {
    if (!canCancelTransport(transport) || cancellingId.value !== null) return
    confirm.require({
      header: 'Anulować transport?',
      message: `Czy na pewno anulować transport #${transport.id}? Zlecenie zniknie z aktywnych transportów.`,
      acceptLabel: 'Anuluj transport',
      rejectLabel: 'Wróć',
      accept: async () => {
        if (cancellingId.value !== null) return
        cancellingId.value = transport.id
        try {
          await driversApiClient.cancelTransport(transport.id)
          toast.success('Transport został anulowany.')
          await loadTransports()
        } catch (error) {
          toast.error(error instanceof Error ? error.message : 'Nie udało się anulować transportu.')
        } finally {
          cancellingId.value = null
        }
      },
    })
  }

  function openCreateDialog(): void {
    if (!canCreate.value) return
    saveError.value = ''
    createDialogVisible.value = true
  }

  watch(
    [() => route.query.create, canCreate],
    ([create, allowed]) => {
      if (create !== 'true' || !allowed) return
      openCreateDialog()
      const query = { ...route.query }
      delete query.create
      void router.replace({ query })
    },
    { immediate: true },
  )

  useDriverTransportsSocket(loadTransports)
  onMounted(() => {
    void refresh()
  })
  onScopeDispose(() => {
    listRequest++
  })

  return {
    createDialogVisible,
    openCreateDialog,
    cancellingId,
    canCancelTransport,
    confirmCancelTransport,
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
