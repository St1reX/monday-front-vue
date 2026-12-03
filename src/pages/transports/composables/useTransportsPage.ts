import { computed, onMounted, onScopeDispose, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiError } from '@/api/errors'
import { driversApiClient } from '@/api/drivers/DriversApiClient'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { useDriverTransportsSocket } from '../sockets/useDriverTransportsSocket'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { driversAccess } from '@/constants/access'
import {
  driverTransportTypeOptions,
  driverTransportTypes,
  driverTransportStatusCodes,
  driverTransportSources,
} from '@/constants/drivers/drivers.const'
import type { DriverTransportType } from '@/types/drivers/drivers.types'
import type { ManualDriverTransportInput } from '@/types/drivers/requests/drivers.request.types'
import type {
  ActiveDriverTransport,
  DriverTransport,
} from '@/types/drivers/responses/drivers.response.types'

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
  const isLoading = ref(false)
  const isSaving = ref(false)
  const loadError = ref('')
  const saveError = ref('')
  const initialType = ref<DriverTransportType>(driverTransportTypes.cut_parts)
  const detailsVisible = ref(false)
  const selectedTransport = ref<DriverTransport | null>(null)
  const detailsId = ref<number | null>(null)
  const detailsLoading = ref(false)
  const detailsError = ref('')
  let detailRequest = 0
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
    () => transports.value.filter((item) => item.status.code === driverTransportStatusCodes.pending).length,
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

  async function loadDetails(id: number): Promise<void> {
    const request = ++detailRequest
    detailsLoading.value = true
    detailsError.value = ''
    try {
      const loaded = await driversApiClient.getTransport(id)
      if (request === detailRequest) selectedTransport.value = loaded
    } catch (error) {
      if (request === detailRequest)
        detailsError.value =
          error instanceof Error ? error.message : 'Nie udało się pobrać szczegółów transportu.'
    } finally {
      if (request === detailRequest) detailsLoading.value = false
    }
  }

  function selectTransport(id: number): void {
    selectedTransport.value = null
    detailsId.value = id
    detailsVisible.value = true
    void loadDetails(id)
  }

  async function refresh(): Promise<void> {
    await Promise.all([
      loadTransports(),
      ...(detailsVisible.value && detailsId.value !== null ? [loadDetails(detailsId.value)] : []),
    ])
  }

  async function saveTransport(input: ManualDriverTransportInput): Promise<void> {
    if (!canCreate.value || isSaving.value) return
    isSaving.value = true
    saveError.value = ''
    try {
      await driversApiClient.createManualTransport(input)
      createDialogVisible.value = false
      toast.success('Zlecenie transportu zostało dodane.')
      await refresh()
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
      transport.source === driverTransportSources.manual &&
      [driverTransportStatusCodes.pending, driverTransportStatusCodes.accepted].some((status) => status === transport.status.code)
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
    initialType.value = driverTransportTypes.cut_parts
    createDialogVisible.value = true
  }

  watch(
    [() => route.query.create, canCreate],
    ([create, allowed]) => {
      if (create !== 'true' || !allowed) return
      openCreateDialog()
      const type = driverTransportTypeOptions.find(
        (option) => option.value === route.query.type,
      )?.value
      if (type) initialType.value = type
      const query = { ...route.query }
      delete query.create
      delete query.type
      void router.replace({ query })
    },
    { immediate: true },
  )

  watch(detailsVisible, (visible) => {
    if (!visible) detailRequest++
  })
  useDriverTransportsSocket(refresh)
  onMounted(() => {
    void refresh()
  })
  onScopeDispose(() => {
    listRequest++
    detailRequest++
  })

  return {
    initialType,
    detailsVisible,
    selectedTransport,
    detailsLoading,
    detailsError,
    selectTransport,
    createDialogVisible,
    openCreateDialog,
    cancellingId,
    canCancelTransport,
    confirmCancelTransport,
    canCreate,
    transports,
    isLoading,
    isSaving,
    loadError,
    saveError,
    groupedTransports,
    waitingCount,
    refresh,
    saveTransport,
  }
}
