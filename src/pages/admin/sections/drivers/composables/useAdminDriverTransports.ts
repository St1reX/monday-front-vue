import { computed, onMounted, onScopeDispose, ref, watch } from 'vue'
import { driversApiClient } from '@/api/drivers/DriversApiClient'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import type { DriverTransportSource } from '@/types/drivers/drivers.types'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { driversAccess } from '@/constants/access'
import type {
  ManualDriverTransportInput,
  DriverTransportStatusInput,
} from '@/types/drivers/requests/drivers.request.types'
import type {
  DriverTransport,
  DriverTransportUser,
} from '@/types/drivers/responses/drivers.response.types'
import { useDriverTransportsSocket } from '@/pages/transports/sockets/useDriverTransportsSocket'

const pageSize = 50

export function useAdminDriverTransports() {
  const toast = useAppToast()
  const { canAccess } = useRequireAccess()
  const canRead = computed(() => canAccess(driversAccess.read))
  const canCreate = computed(() => canAccess(driversAccess.write))
  const canManage = computed(() => canAccess(driversAccess.manage))
  const isSavingStatus = ref(false)
  const statusSaveError = ref('')
  const transports = ref<DriverTransport[]>([])
  const drivers = ref<DriverTransportUser[]>([])
  const driversError = ref('')
  const statuses = ref<StatusResponse[]>([])
  const statusesLoading = ref(false)
  const statusesError = ref('')
  const statusFilter = ref<string | null>(null)
  const sourceFilter = ref<DriverTransportSource | null>(null)
  const departmentFilter = ref<number | null>(null)
  const driverFilter = ref<number | null>(null)
  const isLoading = ref(false)
  const hasMore = ref(false)
  const loadError = ref('')
  const detailsVisible = ref(false)
  const selectedTransport = ref<DriverTransport | null>(null)
  const detailsLoading = ref(false)
  const detailsError = ref('')
  const createDialogVisible = ref(false)
  const isSaving = ref(false)
  const saveError = ref('')
  let listRequest = 0
  let detailRequest = 0

  async function loadTransports(append = false): Promise<void> {
    if (!canRead.value || (append && (isLoading.value || !hasMore.value))) return
    const request = ++listRequest
    isLoading.value = true
    loadError.value = ''
    try {
      const loaded = await driversApiClient.getTransports({
        status: statusFilter.value ?? undefined,
        source: sourceFilter.value ?? undefined,
        departmentId: departmentFilter.value ?? undefined,
        driverId: driverFilter.value ?? undefined,
        limit: pageSize,
        beforeId: append ? transports.value.at(-1)?.id : undefined,
      })
      if (request !== listRequest) return
      transports.value = append ? [...transports.value, ...loaded] : loaded
      hasMore.value = loaded.length === pageSize
    } catch (error) {
      if (request === listRequest)
        loadError.value =
          error instanceof Error ? error.message : 'Nie udało się pobrać transportów.'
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
          error instanceof Error ? error.message : 'Nie udało się pobrać szczegółów.'
    } finally {
      if (request === detailRequest) detailsLoading.value = false
    }
  }
  function selectTransport(transport: DriverTransport): void {
    statusSaveError.value = ''
    selectedTransport.value = transport
    detailsVisible.value = true
    void loadDetails(transport.id)
  }
  async function refresh(): Promise<void> {
    await Promise.all([
      loadTransports(),
      detailsVisible.value && selectedTransport.value
        ? loadDetails(selectedTransport.value.id)
        : Promise.resolve(),
    ])
  }
  function openCreateDialog(): void {
    saveError.value = ''
    createDialogVisible.value = true
  }
  async function saveManualTransport(input: ManualDriverTransportInput): Promise<void> {
    if (!canCreate.value || isSaving.value) return
    isSaving.value = true
    saveError.value = ''
    try {
      const created = await driversApiClient.createManualTransport(input)
      createDialogVisible.value = false
      toast.success('Zlecenie przewozu zostało utworzone.', `Transport #${created.id}`)
      await refresh()
    } catch (error) {
      saveError.value =
        error instanceof Error ? error.message : 'Nie udało się utworzyć transportu.'
    } finally {
      isSaving.value = false
    }
  }
  async function saveTransportStatus(input: DriverTransportStatusInput): Promise<void> {
    if (!canManage.value || isSavingStatus.value || !selectedTransport.value) return
    const id = selectedTransport.value.id
    isSavingStatus.value = true
    statusSaveError.value = ''
    detailRequest++
    try {
      const updated = await driversApiClient.updateTransportStatus(id, input)
      if (selectedTransport.value?.id === id) selectedTransport.value = updated
      toast.success('Status transportu został zapisany.')
      await refresh()
    } catch (error) {
      statusSaveError.value =
        error instanceof Error ? error.message : 'Nie udało się zapisać statusu.'
    } finally {
      isSavingStatus.value = false
    }
  }

  async function loadStatuses(): Promise<void> {
    if (!canRead.value) return
    statusesLoading.value = true
    statusesError.value = ''
    try {
      statuses.value = await driversApiClient.getStatuses()
    } catch (error) {
      statusesError.value =
        error instanceof Error ? error.message : 'Nie udało się pobrać statusów transportu.'
    } finally {
      statusesLoading.value = false
    }
  }
  async function loadDrivers(): Promise<void> {
    if (!canRead.value) return
    driversError.value = ''
    try {
      drivers.value = await driversApiClient.getDrivers()
    } catch (error) {
      driversError.value =
        error instanceof Error ? error.message : 'Nie udało się pobrać kierowców.'
    }
  }
  watch([statusFilter, sourceFilter, departmentFilter, driverFilter], () => {
    void loadTransports()
  })
  watch(detailsVisible, (visible) => {
    if (!visible) {
      detailRequest++
      detailsLoading.value = false
    }
  })
  useDriverTransportsSocket(refresh)
  onMounted(() => {
    void loadTransports()
    void loadDrivers()
    void loadStatuses()
  })
  onScopeDispose(() => {
    listRequest++
    detailRequest++
  })
  return {
    canManage,
    isSavingStatus,
    statusSaveError,
    saveTransportStatus,
    canRead,
    canCreate,
    transports,
    drivers,
    driversError,
    loadDrivers,
    statuses,
    statusesLoading,
    statusesError,
    loadStatuses,
    statusFilter,
    sourceFilter,
    departmentFilter,
    driverFilter,
    isLoading,
    hasMore,
    loadError,
    detailsVisible,
    selectedTransport,
    detailsLoading,
    detailsError,
    createDialogVisible,
    isSaving,
    saveError,
    loadTransports,
    selectTransport,
    refresh,
    openCreateDialog,
    saveManualTransport,
  }
}
