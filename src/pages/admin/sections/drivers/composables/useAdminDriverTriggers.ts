import { computed, onMounted, onScopeDispose, ref } from 'vue'

import { driverSocketEvents } from '@/sockets/drivers/driversSocketEvents.const'
import { useSocketPresence } from '@/composables/socket/useSocketPresence'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { socketClient } from '@/sockets/SocketClient'
import { driversSocketPage } from '@/pages/transports/sockets/driverSocketPages'
import { driversApiClient } from '@/api/drivers/DriversApiClient'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { driversAccess } from '@/constants/access'
import type { DriverTriggerInput } from '@/types/drivers/requests/drivers.request.types'
import type { DriverTrigger } from '@/types/drivers/responses/drivers.response.types'

export function useAdminDriverTriggers() {
  const { canAccess } = useRequireAccess()
  const confirm = useAppConfirm()
  const toast = useAppToast()
  const canManage = computed(() => canAccess(driversAccess.manage))
  const triggers = ref<DriverTrigger[]>([])
  const isLoading = ref(false)
  const isSaving = ref(false)
  const loadError = ref('')
  const saveError = ref('')
  const dialogVisible = ref(false)
  const editedTrigger = ref<DriverTrigger | null>(null)
  const search = ref('')
  const departmentFilter = ref<number | null>(null)
  const activityFilter = ref<boolean | null>(null)
  let loadRequest = 0
  const filteredTriggers = computed(() =>
    triggers.value.filter(
      (trigger) =>
        (departmentFilter.value === null || trigger.departmentId === departmentFilter.value) &&
        (activityFilter.value === null || trigger.active === activityFilter.value) &&
        (!search.value.trim() ||
          [
            trigger.name,
            trigger.department?.name ?? '',
            trigger.laser?.name ?? '',
            trigger.contractor?.name ?? '',
          ].some((value) =>
            value.toLocaleLowerCase('pl').includes(search.value.trim().toLocaleLowerCase('pl')),
          )),
    ),
  )
  async function loadTriggers(): Promise<void> {
    if (!canManage.value) return
    const request = ++loadRequest
    isLoading.value = true
    loadError.value = ''
    try {
      const loaded = await driversApiClient.getTriggers()
      if (request === loadRequest) triggers.value = loaded
    } catch (error) {
      if (request === loadRequest)
        loadError.value = error instanceof Error ? error.message : 'Nie udało się pobrać triggerów.'
    } finally {
      if (request === loadRequest) isLoading.value = false
    }
  }
  function openCreateDialog(): void {
    editedTrigger.value = null
    saveError.value = ''
    dialogVisible.value = true
  }
  function openEditDialog(trigger: DriverTrigger): void {
    editedTrigger.value = trigger
    saveError.value = ''
    dialogVisible.value = true
  }
  async function saveTrigger(input: DriverTriggerInput): Promise<void> {
    if (!canManage.value || isSaving.value) return
    isSaving.value = true
    saveError.value = ''
    try {
      if (editedTrigger.value) await driversApiClient.updateTrigger(editedTrigger.value.id, input)
      else await driversApiClient.createTrigger(input)
      dialogVisible.value = false
      toast.success('Trigger został zapisany.', input.name)
      await loadTriggers()
    } catch (error) {
      saveError.value = error instanceof Error ? error.message : 'Nie udało się zapisać triggera.'
    } finally {
      isSaving.value = false
    }
  }
  function confirmDeactivateTrigger(trigger: DriverTrigger): void {
    if (!canManage.value) return
    confirm.require({
      header: 'Wyłączyć trigger?',
      message: `Trigger „${trigger.name}” przestanie tworzyć nowe transporty. Istniejące transporty pozostaną bez zmian.`,
      acceptLabel: 'Wyłącz',
      accept: async () => {
        try {
          await driversApiClient.deactivateTrigger(trigger.id)
          toast.success('Trigger został wyłączony.', trigger.name)
          await loadTriggers()
        } catch (error) {
          toast.error(error instanceof Error ? error.message : 'Nie udało się wyłączyć triggera.')
        }
      },
    })
  }
  useSocketPresence(() => (canManage.value ? driversSocketPage : null), 'triggers')
  useSocketEvent(driverSocketEvents.triggersChanged, () => {
    void loadTriggers()
  })
  useSocketEvent('connect', () => {
    if (canManage.value)
      void socketClient.enterPresence(driversSocketPage, 'triggers').then(loadTriggers)
  })
  onMounted(() => {
    void loadTriggers()
  })
  onScopeDispose(() => {
    loadRequest++
  })
  return {
    canManage,
    triggers,
    filteredTriggers,
    isLoading,
    isSaving,
    loadError,
    saveError,
    dialogVisible,
    editedTrigger,
    search,
    departmentFilter,
    activityFilter,
    loadTriggers,
    openCreateDialog,
    openEditDialog,
    saveTrigger,
    confirmDeactivateTrigger,
  }
}
